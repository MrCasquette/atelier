import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Littéraux, pas des variables : ces deux ports disent le rang de la pile (ADR-0054). Ce serveur
// n'existe qu'en développement — en production le dashboard est servi par l'API, sans port à lui.
const ADMIN_PORT = 3210;
const API_PORT = 8201; // l'API des sources, celle que `bun run dev prisme` fait tourner

export default defineConfig({
  // Le dashboard est servi sous `/-/admin` par l'API (ADR-0052). Les assets sont donc référencés sous
  // ce préfixe, en développement comme en production : le code ne connaît qu'une topologie.
  base: '/-/admin/',
  plugins: [vue(), tailwindcss()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: ADMIN_PORT,
    proxy: {
      '/api': {
        target: `http://localhost:${API_PORT}`,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
