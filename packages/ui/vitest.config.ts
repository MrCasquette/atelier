import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

// Vitest, et non `bun test` : Bun ne compile pas les `.vue`. Le front tourne sous Node (ADR-0003).
export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'happy-dom',
    include: ['src/**/*.test.ts'],
  },
});
