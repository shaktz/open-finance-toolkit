import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { hosting, securityHeaders } from './build/hosting';
import { site } from './src/config/site';

export default defineConfig({
  base: site.base,
  plugins: [react(), tailwindcss(), hosting()],
  // The polyfill uses fetch, which the security policy refuses.
  build: { modulePreload: { polyfill: false } },
  preview: { headers: securityHeaders },
  test: { include: ['src/**/*.test.ts'] },
});
