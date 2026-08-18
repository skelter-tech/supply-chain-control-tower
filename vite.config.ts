/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    globals: true,
    // Testes de integração geram um mundo sintético de ~10k combinações
    // loja×SKU, simulam 72h e otimizam transferências — alguns rodam o
    // pipeline completo mais de uma vez (reprodutibilidade). Legitimamente
    // mais pesado que o default de 5s, especialmente sob contenção quando
    // toda a suíte roda em paralelo.
    testTimeout: 45_000,
    // e2e/ usa @playwright/test, não vitest — roda via `npm run test:e2e`.
    // Mantém os defaults do Vitest (node_modules, dist, etc.) e só acrescenta e2e/.
    exclude: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.{idea,git,cache,output,temp}/**',
      '**/{vite,vitest}.config.*',
      'e2e/**',
    ],
  },
})
