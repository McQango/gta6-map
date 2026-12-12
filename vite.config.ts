import gameplay from './src/data/gameplay.json';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH?.trim() || '/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'gameplay-index',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'data/gameplay.json',
          source: JSON.stringify(gameplay),
        });
      },
    },
  ],
});
