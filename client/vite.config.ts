import { defineConfig } from 'vite';

// GitHub Pages serves the site from /stick-scuffle/.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/stick-scuffle/' : '/',
  server: { port: 5173 },
}));
