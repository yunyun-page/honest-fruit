import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const middlewareStub = fileURLToPath(new URL('./tests/vitest/stubs/astro-middleware.ts', import.meta.url));

export default defineConfig({
  test: {
    projects: [
      {
        resolve: {
          alias: {
            'astro:middleware': middlewareStub,
          },
        },
        test: {
          name: 'unit',
          environment: 'node',
          include: ['tests/vitest/security-headers.test.ts'],
          testTimeout: 30_000,
        },
      },
      {
        resolve: {
          alias: {
            'astro:middleware': middlewareStub,
          },
        },
        test: {
          name: 'ssr',
          environment: 'node',
          include: ['tests/vitest/compare-ssr.test.ts', 'tests/vitest/sri-stylesheets.test.ts'],
          globalSetup: ['./tests/vitest/global-setup.ts'],
          testTimeout: 60_000,
          hookTimeout: 180_000,
        },
      },
    ],
  },
});
