import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

// Raiz do monorepo: o site lê o CHANGELOG.md e as imagens de docs/assets.
const root = fileURLToPath(new URL('../..', import.meta.url))

const nextConfig: NextConfig = {
  // Servidor Node enxuto para a VPS (atrás do Caddy), sem node_modules inteiro.
  output: 'standalone',
  outputFileTracingRoot: root,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root,
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
