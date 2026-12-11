import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globals: false,
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 15000,
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/generated/**', 'src/**/*.d.ts'],
      thresholds: {
        lines: 85,
        'src/services/**/*.ts': {
          lines: 90,
        },
        'src/modules/**/*Service.ts': {
          lines: 90,
        },
        'src/domain/**/*.ts': {
          lines: 90,
        },
      },
    },
  },
});
