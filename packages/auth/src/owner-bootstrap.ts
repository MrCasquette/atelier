import { stdin, stdout } from 'node:process';
import { db, eq } from '@repo/db';
import { role, user } from './schema';

// L'amorçage du propriétaire de l'installation (ADR-0057) — accès direct à la base, sans HTTP ni
// cookie. Il remplace les variables `ADMIN_EMAIL`/`ADMIN_PASSWORD`, qui faisaient vivre le secret du
// compte le plus puissant du système en clair dans un fichier de configuration.
//
// Il vit ICI, dans le paquet qui possède `user` et `role`, parce que c'est sa deuxième occurrence :
// Prisme amorce son propriétaire exactement comme Échoppe. Le seul écart entre les deux tient à
// deux étiquettes, que le produit passe.
//
// La charte de ce paquet dit « ni route, ni plugin Elysia », et cela reste vrai : elle vise la
// traduction d'un refus en HTTP, qui est du produit. Une commande d'exploitation n'est pas une
// route — elle ne traverse aucune frontière web, et son appelant est déjà dans le conteneur.
//
// INTERACTIF SEUL, délibérément : pas de `--password`, pas de lecture sur stdin. Un mode non
// interactif est le chemin par lequel un mot de passe revient dans un fichier, un historique de
// shell ou une définition de tâche.
//
// Il amorce, il n'administre pas : dès qu'un utilisateur existe, il refuse et renvoie vers
// l'invitation (ADR-0048), où le créateur ne connaît jamais le mot de passe.

const MIN_PASSWORD_LENGTH = 12;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ENTER = ['\r', '\n'];
const INTERRUPT = '\u0003';
const BACKSPACE = ['\u007f', '\b'];

function fail(message: string): never {
  console.error(`✗ ${message}`);
  process.exit(1);
}

/**
 * Ce qu'un `chunk` portait au-delà du retour ligne. Le mode brut ne découpe pas les lignes : un
 * collage arrive d'un bloc, et sans report la saisie suivante perdrait son début.
 */
let pending = '';

/**
 * Lit une ligne au terminal. `hidden` n'écrit aucun écho — un mot de passe ne doit apparaître ni à
 * l'écran, ni dans le défilement d'un terminal resté ouvert.
 */
function ask(prompt: string, hidden = false): Promise<string> {
  if (!stdin.isTTY) {
    fail('Cette commande demande un terminal — avec Docker, pensez à `exec -it`.');
  }

  // L'écho se coupe AVANT que l'invite paraisse : ce qui est tapé dès qu'on la lit ne s'affiche pas.
  stdin.setRawMode(true);
  stdout.write(prompt);
  stdin.resume();
  stdin.setEncoding('utf8');

  return new Promise((resolve, reject) => {
    let buffer = '';

    function cleanup(): void {
      stdin.off('data', onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
    }

    /** Rend `true` quand la ligne est complète ; le reste du chunk part dans `pending`. */
    function feed(chunk: string): boolean {
      for (let index = 0; index < chunk.length; index++) {
        const char = chunk.charAt(index);

        if (ENTER.includes(char)) {
          // Un terminal envoie `\r`, un pseudo-terminal `\n`, certains les deux : la paire compte
          // pour une seule fin de ligne.
          const next = chunk[index + 1];
          const skip = next && next !== char && ENTER.includes(next) ? 2 : 1;
          pending = chunk.slice(index + skip);
          return true;
        }
        if (char === INTERRUPT) {
          cleanup();
          reject(new Error('Interrompu.'));
          return false;
        }
        if (BACKSPACE.includes(char)) {
          if (buffer.length === 0) continue;
          buffer = buffer.slice(0, -1);
          if (!hidden) stdout.write('\b \b');
          continue;
        }
        if (char < ' ') continue;
        buffer += char;
        if (!hidden) stdout.write(char);
      }
      return false;
    }

    function onData(chunk: string): void {
      if (feed(chunk)) {
        cleanup();
        resolve(buffer);
      }
    }

    const carried = pending;
    pending = '';
    if (carried && feed(carried)) {
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      resolve(buffer);
      return;
    }

    stdin.on('data', onData);
  });
}

/**
 * Ce que le produit apporte : deux étiquettes, et rien d'autre.
 *
 * Tout le reste — la règle du compte unique, l'exigence d'un terminal, la longueur minimale, le
 * hachage Argon2id, le rôle `admin` créé au besoin — appartient à l'amorçage lui-même et ne varie
 * pas d'un produit à l'autre.
 */
export type OwnerBootstrapProduct = {
  /** Le patronyme du compte amorcé. Cosmétique, mais il apparaît dans l'administration. */
  readonly lastName: string;
  /** Où se connecter, une fois le compte créé. */
  readonly adminPath: string;
};

/** Postgres rend `42P01` pour une table absente ; Drizzle le range dans la cause de son erreur. */
function isMissingTable(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  if ('code' in error && error.code === '42P01') return true;
  return 'cause' in error && isMissingTable(error.cause);
}

/** Le premier compte déjà présent, ou l'échec qui dit quoi faire quand le schéma n'existe pas. */
async function findExistingUser() {
  try {
    const [existing] = await db.select({ email: user.email }).from(user).limit(1);
    return existing;
  } catch (error) {
    if (!isMissingTable(error)) throw error;
    fail(
      "Le schéma n'est pas encore en place : les migrations n'ont pas fini de s'appliquer. " +
        "Attendez que l'API soit saine (`docker compose up -d --wait`), puis relancez.",
    );
  }
}

/** Redemande jusqu'à obtenir une adresse recevable — une faute de frappe ne fait pas tout reprendre. */
async function askEmail(): Promise<string> {
  for (;;) {
    const email = (await ask('  E-mail       : ')).trim().toLowerCase();
    if (EMAIL_PATTERN.test(email)) return email;
    console.error('  ✗ Adresse e-mail invalide.');
  }
}

/** Annonce l'exigence avant la saisie, et redemande au lieu d'abandonner. `Ctrl-C` interrompt. */
async function askPassword(): Promise<string> {
  console.log(`  (mot de passe de ${MIN_PASSWORD_LENGTH} caractères au minimum)`);
  for (;;) {
    const password = await ask('  Mot de passe : ', true);
    if (password.length < MIN_PASSWORD_LENGTH) {
      console.error(`  ✗ Trop court (${password.length} sur ${MIN_PASSWORD_LENGTH}).`);
      continue;
    }
    if ((await ask('  Confirmation : ', true)) === password) return password;
    console.error('  ✗ Les deux saisies diffèrent.');
  }
}

/** Demande, vérifie, crée. Ne rend jamais la main : la commande sort par `process.exit`. */
export async function bootstrapOwner(product: OwnerBootstrapProduct): Promise<never> {
  const existingUser = await findExistingUser();
  if (existingUser) {
    fail(
      `Un compte existe déjà (${existingUser.email}). Les suivants se créent par invitation, depuis l'administration.`,
    );
  }

  console.log("Amorçage du propriétaire de l'installation.\n");

  const email = await askEmail();
  const password = await askPassword();

  // Le premier compte porte le rôle `admin` et le drapeau : il n'y a pas de rôle « propriétaire »
  // (ADR-0047). Ce qui fait le propriétaire est `isOwner`, et rien d'autre.
  let [administratorRole] = await db.select().from(role).where(eq(role.key, 'admin'));

  if (!administratorRole) {
    [administratorRole] = await db
      .insert(role)
      .values({
        key: 'admin',
        name: 'Administrateur',
        description: 'Administrateur — tout, hors gouvernance sensible',
        scope: 'admin',
        isSystem: true,
      })
      .returning();
  }

  const passwordHash = await Bun.password.hash(password, {
    algorithm: 'argon2id',
    memoryCost: 19456,
    timeCost: 2,
  });

  await db.insert(user).values({
    email,
    passwordHash,
    firstName: 'Admin',
    lastName: product.lastName,
    role: administratorRole.id,
    isOwner: true,
    isActive: true,
  });

  console.log(`\n✓ Propriétaire « ${email} » créé.`);
  console.log(
    `  Connectez-vous à ${product.adminPath}, puis invitez les comptes suivants depuis l'administration.`,
  );
  process.exit(0);
}
