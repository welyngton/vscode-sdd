import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base precisa bater com o nome do repositório para funcionar no GitHub Pages.
export default defineConfig({
  base: process.env.VITE_BASE ?? '/vscode-sdd/',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 4000,
  },
});
