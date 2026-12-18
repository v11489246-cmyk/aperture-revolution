import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { nodeShims } from './vite.html.config.js';

const root = fileURLToPath(new URL('.', import.meta.url));
// HTTPS=1 npm run dev  -> self-signed HTTPS so a Quest on your LAN can use WebXR + microphone.
export default defineConfig({
  root,
  plugins: process.env.HTTPS ? [basicSsl()] : [],
  resolve: { alias: nodeShims },
  server: {
    host: '0.0.0.0', port: 5173,
    fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] },
    proxy: { '/ws': { target: 'ws://localhost:' + (process.env.PORT || 8080), ws: true } },
  },
  build: { outDir: 'dist', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 2000 },
});
