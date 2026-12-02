import tailwindcss from '@tailwindcss/vite';
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

// Le catalogue : une page qui montre chaque composant dans ses états, pour les regarder en vrai
// sous les six thèmes. `bun run dev` dans ce paquet.
export default defineConfig({
  root: 'playground',
  plugins: [vue(), tailwindcss()],
});
