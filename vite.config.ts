import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { cloudflare } from '@cloudflare/vite-plugin';

export default defineConfig(({ command }) => ({
  base: './',
  // The site is static assets only, so the Cloudflare plugin is needed just to
  // produce cf's build output. Plain Vite serves `pnpm dev` without a local
  // Workers runtime.
  plugins: [tailwindcss(), command === 'build' && cloudflare()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  worker: {
    format: 'es',
  },
}));
