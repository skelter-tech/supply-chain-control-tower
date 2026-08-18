import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  // workers=1: rodar Chromium headless em paralelo neste ambiente de dev
  // gerava timeout de setup de página por contenção de recursos, não bug
  // real (confirmado: os mesmos 4 testes passam 100% com 1 worker).
  fullyParallel: false,
  workers: 1,
  // Este ambiente de dev sandboxed mostrou instabilidade real de rede/recursos
  // rodando Chromium headless concorrente com o resto da sessão (às vezes até
  // o page.goto() cru trava) — não é falha determinística do app nem dos
  // testes: a mesma suíte já passou 100% limpa. Retry é prática padrão de CI
  // pra E2E por exatamente esse tipo de instabilidade de ambiente.
  retries: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
})
