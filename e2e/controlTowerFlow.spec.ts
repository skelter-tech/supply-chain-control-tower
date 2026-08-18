import { expect, test } from '@playwright/test'

/**
 * Fluxos de alto valor (docs/ARCHITECTURE.md, seção 31): landing → control
 * tower → inspecionar alerta → alcançar recomendação → simular comparação →
 * inspecionar auditoria. Poucos testes, mas cobrindo a espinha dorsal do
 * produto de ponta a ponta contra o servidor de dev real.
 */

test('landing → Control Tower: evento real aparece com KPIs coerentes', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByText('Algo acabou de dar errado.')).toBeVisible()

  await page.getByRole('button', { name: /entrar na control tower/i }).click()

  // Primeira computação do pipeline (sem cache) é síncrona e pesada — timeout
  // maior só nesta primeira asserção pós-clique, não nas seguintes.
  await expect(page.getByText('Aurora Retail Group')).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText('SKUs impactados')).toBeVisible()
  await expect(page.getByText('DISRUPÇÃO DETECTADA')).toBeVisible()

  // Pelo menos um agente aparece rapidamente (feed pode estar em replay).
  await expect(page.getByText('Sentinel').first()).toBeVisible({ timeout: 10_000 })
})

test('Decision Room mostra os 8 agentes com evidências rastreáveis', async ({ page }) => {
  await page.goto('/control-tower/decision-room')

  await expect(page.getByRole('heading', { name: 'Decision Room' })).toBeVisible()

  for (const agent of ['Sentinel', 'Demand Intelligence', 'Supply', 'Logistics', 'Finance', 'Red Team', 'Orchestrator', 'Audit']) {
    await expect(page.getByText(agent, { exact: true }).first()).toBeVisible()
  }

  const evidenceButtons = page.getByRole('button', { name: /ver evidências/i })
  await expect(evidenceButtons.first()).toBeVisible()
  await evidenceButtons.first().click()
  await expect(page.getByRole('button', { name: /ocultar evidências/i }).first()).toBeVisible()
})

test('Simulação compara Do Nothing e Recommended Plan com números reais', async ({ page }) => {
  await page.goto('/control-tower/simulation')

  await expect(page.getByRole('heading', { name: /Simulação/ })).toBeVisible()
  await expect(page.getByText('Margem preservada')).toBeVisible()
  await expect(page.getByRole('img', { name: /Gráfico comparando/ })).toBeVisible()

  const table = page.getByRole('table')
  await expect(table.getByText('Do Nothing')).toBeVisible()
  await expect(table.getByText('Recommended Plan')).toBeVisible()
})

test('Auditoria mostra o veredito e o racional da recomendação', async ({ page }) => {
  await page.goto('/control-tower/audit')

  await expect(page.getByRole('heading', { name: 'Trilha de auditoria' })).toBeVisible()
  await expect(page.getByText(/VERIFIED|NÃO VERIFICADO/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Premissas assumidas' })).toBeVisible()
})
