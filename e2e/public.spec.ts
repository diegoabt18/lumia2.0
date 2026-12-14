import { expect, test } from '@playwright/test'

/**
 * Flujos públicos que renderizan sin backend ni servicios externos.
 * Las páginas de catálogo toleran una API caída (useAsyncData con fallback), así que estos
 * tests son resilientes a la ausencia de datos de producto.
 */

test('la home renderiza layout y título', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/LUMIA/i)
  await expect(page.locator('footer')).toBeVisible()
})

test('el checkout con carrito vacío muestra el estado vacío', async ({ page }) => {
  await page.goto('/checkout')
  await expect(page.getByText('Tu carrito está vacío')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir al catálogo' })).toBeVisible()
})

test('la página de carrito carga', async ({ page }) => {
  const res = await page.goto('/cart')
  expect(res?.status()).toBeLessThan(400)
  await expect(page.locator('footer')).toBeVisible()
})

test('una página legal renderiza contenido', async ({ page }) => {
  const res = await page.goto('/legal/terms')
  expect(res?.status()).toBeLessThan(400)
  await expect(page.locator('h1, h2').first()).toBeVisible()
})

test('robots.txt bloquea rutas privadas (valida Fase 3)', async ({ request }) => {
  const res = await request.get('/robots.txt')
  expect(res.ok()).toBeTruthy()
  const body = await res.text()
  expect(body).toContain('Disallow: /admin/')
  expect(body).toContain('Disallow: /checkout')
  expect(body).toContain('Disallow: /thank-you')
})

test('sitemap.xml responde como XML válido', async ({ request }) => {
  const res = await request.get('/sitemap.xml')
  expect(res.ok()).toBeTruthy()
  expect(await res.text()).toContain('<urlset')
})
