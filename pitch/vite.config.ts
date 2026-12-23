import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      // the pitch site, the airport software (terminal.html), the live-operations variant (link.html) and the full suite
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        terminal: resolve(import.meta.dirname, 'terminal.html'),
        link: resolve(import.meta.dirname, 'link.html'),
        aoc: resolve(import.meta.dirname, 'aoc.html'),
      },
    },
  },
});
