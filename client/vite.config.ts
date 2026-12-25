import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: '0.0.0.0', port: 4200 },
  preview: { host: '0.0.0.0', port: 4200 },
  build: {
    outDir: 'dist/demo/browser',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'firebase-vendor', test: /node_modules[\\/](?:firebase|@firebase)[\\/]/, priority: 20 },
            { name: 'map-vendor', test: /node_modules[\\/](?:leaflet|react-leaflet)[\\/]/, priority: 20 },
            { name: 'react-vendor', test: /node_modules[\\/](?:react|react-dom|react-router-dom)[\\/]/, priority: 15 },
            { name: 'vendor', test: /node_modules[\\/]/, priority: 1 },
          ],
        },
      },
    },
  },
});