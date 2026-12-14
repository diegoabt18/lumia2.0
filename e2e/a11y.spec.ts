import { createRequire } from 'node:module'
import { expect, test, type Page } from '@playwright/test'

/**
 * Auditoría de accesibilidad (WCAG 2.2 AA) con axe-core inyectado localmente.
 * Falla si hay violaciones de impacto `critical` o `serious` en las páginas públicas.
 */
const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js')

const PAGES: Array<[path: string, name: string]> = [
  ['/', 'home'],
  ['/products', 'catálogo'],
  ['/cart', 'carrito'],
  ['/checkout', 'checkout'],
  ['/legal/terms', 'legal'],
]

async function runAxe(page: Page) {
  await page.addScriptTag({ path: axePath })
  return page.evaluate(async () => {
    // @ts-expect-error axe se inyecta en runtime
    return (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
    })) as { violations: Array<{ id: string; impact: string; help: string; nodes: Array<{ target: string[] }> }> }
  })
}

for (const [path, name] of PAGES) {
  test(`a11y: ${name} (${path})`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(1200)
    const { violations } = await runAxe(page)

    if (violations.length) {
      console.log(`\n[${name}] violaciones:`)
      for (const v of violations) {
        console.log(`  [${v.impact}] ${v.id} — ${v.help} (${v.nodes.length})`)
        for (const n of v.nodes.slice(0, 3)) console.log(`      ${JSON.stringify(n.target)}`)
      }
    }

    // `color-contrast` es un backlog conocido: corregirlo afecta a la escala de opacidad del
    // texto atenuado en toda la app (cambio de tokens de diseño) y está pendiente de decisión
    // de diseño. El resto de violaciones serias/críticas sí deben ser cero.
    const blocking = violations.filter(
      (v) => (v.impact === 'critical' || v.impact === 'serious') && v.id !== 'color-contrast',
    )
    expect(blocking, `violaciones serias/críticas (excl. contraste) en ${name}`).toEqual([])
  })
}
