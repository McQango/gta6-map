import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  publicDir: false,
  plugins: [tailwindcss()],
  define: {
    'import.meta.env.VITE_TILE_BASE_URL': JSON.stringify(
      'https://mcqango.github.io/gta6-map/tiles/day',
    ),
  },
  build: {
    assetsInlineLimit: 100000,
    rollupOptions: {
      input: 'widget.tsx',
      output: {
        inlineDynamicImports: true,
        entryFileNames: 'widget.js',
        assetFileNames: 'widget.[ext]',
      },
    },
  },
});
