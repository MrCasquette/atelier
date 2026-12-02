import { computed, readonly, ref } from 'vue';
import { api, type ApiData } from '@/lib/api';
import { errorMessage } from '@/lib/fault';

type Me = ApiData<ReturnType<typeof api.auth.me.get>>;

export type LoginResult = { ok: true } | { ok: false; message: string };

const UNREACHABLE = 'Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez.';
const LOGIN_FAILED = 'Connexion impossible. Réessayez.';

// L'état de la session est unique pour toute l'application.
const user = ref<Me['user'] | null>(null);
// Faux tant que la session n'a pas été interrogée une première fois : le routeur attend ce moment
// avant de décider d'envoyer vers la connexion.
const checked = ref(false);

export function useAuth() {
  /** Interroge la session. Vrai quand quelqu'un est connecté. */
  async function checkAuth(): Promise<boolean> {
    try {
      const { data, error } = await api.auth.me.get();
      user.value = error ? null : data.user;
    } catch {
      // Serveur injoignable : on ne sait pas, donc personne n'est tenu pour connecté.
      user.value = null;
    }
    checked.value = true;
    return user.value !== null;
  }

  async function login(email: string, password: string): Promise<LoginResult> {
    try {
      const { error } = await api.auth.login.post({ email, password });
      if (error) return { ok: false, message: errorMessage(error, LOGIN_FAILED) };
    } catch {
      return { ok: false, message: UNREACHABLE };
    }
    return (await checkAuth()) ? { ok: true } : { ok: false, message: LOGIN_FAILED };
  }

  /** Ferme la session. Faux quand le serveur n'a pas pu la fermer : la personne reste alors connectée. */
  async function logout(): Promise<boolean> {
    try {
      const { error } = await api.auth.logout.post();
      if (error) return false;
    } catch {
      return false;
    }
    user.value = null;
    return true;
  }

  return {
    user: readonly(user),
    checked: readonly(checked),
    isAuthenticated: computed(() => user.value !== null),
    checkAuth,
    login,
    logout,
  };
}
