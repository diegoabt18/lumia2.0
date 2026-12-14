import { defineConfig } from 'vitest/config'

// Tests de lógica pura (sin Nuxt): pricing, SEO y utilidades de `shared/`.
export default defineConfig({
  test: {
    include: ['shared/**/*.test.ts', 'server/**/*.test.ts'],
    environment: 'node',
  },
})
