import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('a raiz leva ao idioma do navegador', async ({ browser }) => {
  for (const [locale, path] of [
    ['pt-BR', '/pt-BR'],
    ['en-US', '/en'],
  ] as const) {
    const page = await browser.newPage({ locale })
    await page.goto('/')
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await page.close()
  }
})

test('troca de idioma pelo cabeçalho', async ({ page }) => {
  await page.goto('/pt-BR')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Seus estudos num quadro, do backlog ao feito',
  )
  await page.getByRole('link', { name: 'English' }).click()
  await expect(page).toHaveURL(/\/en$/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('baixar mostra a versão ou o aviso, e as novidades vêm do CHANGELOG', async ({ page }) => {
  await page.goto('/pt-BR/download')
  await expect(page.getByText(/^Versão \d+\.\d+\.\d+$|^Não foi possível/)).toBeVisible()
  await page.goto('/en/changelog')
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(/^\[\d+\.\d+\.\d+\]/)
})

test('imagem de compartilhamento por idioma', async ({ page, request }) => {
  await page.goto('/en')
  const og = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(og).toContain('/en/opengraph-image')
  const response = await request.get(new URL(og!).pathname + new URL(og!).search)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('image/png')
})

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`tema ${colorScheme}`, () => {
    test.use({ colorScheme })

    test('acessibilidade (axe) nas páginas', async ({ page }) => {
      for (const path of ['/pt-BR', '/en/download', '/pt-BR/changelog']) {
        await page.goto(path)
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        expect(results.violations, path).toEqual([])
      }
    })
  })
}
