import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Les composants se testent sous Vitest (`*.spec.ts`) parce que Bun ne compile pas les `.vue` ; la
// logique pure garde `bun test` (`*.test.ts`, sous `src/lib`). Même raison, même partage que `@repo/ui`.
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.spec.ts'],
  },
});
