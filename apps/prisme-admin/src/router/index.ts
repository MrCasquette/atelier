import { createRouter, createWebHistory } from 'vue-router';
import { useAuth } from '@/composables/useAuth';

declare module 'vue-router' {
  interface RouteMeta {
    /** Visible sans session : la connexion, et plus tard l'acceptation d'une invitation. */
    public?: boolean;
    /** L'entrée de navigation que l'écran prolonge : une page de détail garde sa liste allumée. */
    section?: 'pages';
  }
}

const router = createRouter({
  // Même préfixe que `base` dans vite.config.ts : le dashboard vit sous `/-/admin` (ADR-0052), le
  // routeur le retire donc avant de résoudre ses propres chemins.
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/connexion',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      // Le cadre des pages connectées ; chaque écran s'ajoute en enfant.
      path: '/',
      component: () => import('@/views/AdminShell.vue'),
      children: [
        { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
        {
          path: 'pages',
          name: 'pages',
          component: () => import('@/views/PagesView.vue'),
          meta: { section: 'pages' },
        },
        {
          path: 'pages/:id',
          name: 'page-edit',
          component: () => import('@/views/PageEditView.vue'),
          meta: { section: 'pages' },
        },
        { path: 'mediatheque', name: 'media', component: () => import('@/views/MediaView.vue') },
        { path: 'blocs', name: 'blocks', component: () => import('@/views/BlocksView.vue') },
        {
          path: 'reglages',
          name: 'site-settings',
          component: () => import('@/views/SiteSettingsView.vue'),
        },
        { path: 'cles-api', name: 'api-keys', component: () => import('@/views/ApiKeysView.vue') },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuth();
  if (!auth.checked.value) await auth.checkAuth();

  if (to.meta.public) {
    // Déjà connecté : la page de connexion n'a plus rien à offrir.
    return to.name === 'login' && auth.isAuthenticated.value ? { name: 'home' } : true;
  }
  if (!auth.isAuthenticated.value) return { name: 'login', query: { redirect: to.fullPath } };
  return true;
});

export default router;
