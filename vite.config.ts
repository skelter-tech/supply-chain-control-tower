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
    // loja×SKU e simulam 72h — legitimamente mais pesados que o default de 5s,
    // especialmente sob contenção quando toda a suíte roda em paralelo.
    testTimeout: 20_000,
  },
})
