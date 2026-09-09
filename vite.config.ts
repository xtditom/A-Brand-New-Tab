import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'chrome120', sourcemap: false, modulePreload: false },
  server: { host: '0.0.0.0' },
});
