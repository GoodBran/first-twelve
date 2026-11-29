import { defineConfig } from 'vitest/config';

// Unit tests are plain TypeScript; keep them off vite.config.ts so the
// Cloudflare plugin doesn't spin up a local Workers runtime for every run.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
