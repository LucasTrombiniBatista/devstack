import { defineConfig } from 'vitest/config'

// Código puro: sem DOM, sem IndexedDB.
export default defineConfig({
  test: { environment: 'node', globals: true, include: ['src/**/*.test.ts'] },
})
