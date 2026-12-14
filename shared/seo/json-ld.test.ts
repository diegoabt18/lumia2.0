import { describe, expect, it } from 'vitest'
import { serializeJsonLd } from './json-ld'

describe('serializeJsonLd', () => {
  it('escapa caracteres que podrían romper la etiqueta <script>', () => {
    const out = serializeJsonLd({ name: '</script><script>alert(1)</script>' })
    expect(out).not.toContain('</script>')
    expect(out).not.toContain('<script>')
    expect(out).toContain('\\u003c')
    expect(out).toContain('\\u003e')
  })

  it('escapa el ampersand', () => {
    expect(serializeJsonLd({ name: 'Velas & Aromas' })).toContain('\\u0026')
  })

  it('sigue siendo JSON válido y equivalente tras desescapar', () => {
    const data = { '@type': 'Product', name: 'Vela <lúmina> & luz', price: '12000' }
    const out = serializeJsonLd(data)
    // Las secuencias < etc. son JSON válidas: JSON.parse las restituye.
    expect(JSON.parse(out)).toEqual(data)
  })

  it('escapa los separadores de línea U+2028/U+2029', () => {
    const out = serializeJsonLd({ name: 'a b c' })
    expect(out).toContain('\\u2028')
    expect(out).toContain('\\u2029')
  })
})
