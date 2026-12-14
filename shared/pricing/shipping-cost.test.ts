import { describe, expect, it } from 'vitest'
import {
  buildShippingConfig,
  isShippingVariable,
  quoteShipping,
  remainingForFreeShipping,
} from './shipping-cost'

describe('buildShippingConfig', () => {
  it('sin tarifa ni umbral → envío deshabilitado', () => {
    const c = buildShippingConfig({})
    expect(c.shippingEnabled).toBe(false)
    expect(c.flatRateEnabled).toBe(false)
    expect(c.freeShippingEnabled).toBe(false)
  })

  it('con tarifa fija → habilita envío de tarifa fija', () => {
    const c = buildShippingConfig({ flatRate: 8000 })
    expect(c.shippingEnabled).toBe(true)
    expect(c.flatRateEnabled).toBe(true)
    expect(c.flatRate).toBe(8000)
  })

  it('valores negativos se normalizan a 0', () => {
    expect(buildShippingConfig({ flatRate: -5, freeShippingThreshold: -1 }).flatRate).toBe(0)
  })
})

describe('quoteShipping', () => {
  it('tarifa fija por debajo del umbral cobra el envío', () => {
    const config = buildShippingConfig({ flatRate: 8000, freeShippingThreshold: 100000 })
    const q = quoteShipping(50000, config)
    expect(q.shippingCost).toBe(8000)
    expect(q.freeShipping).toBe(false)
    expect(q.grandTotal).toBe(58000)
  })

  it('al alcanzar el umbral el envío es gratis', () => {
    const config = buildShippingConfig({ flatRate: 8000, freeShippingThreshold: 100000 })
    const q = quoteShipping(120000, config)
    expect(q.shippingCost).toBe(0)
    expect(q.freeShipping).toBe(true)
    expect(q.grandTotal).toBe(120000)
  })

  it('sin tarifa fija el envío es variable (a coordinar)', () => {
    const config = buildShippingConfig({ freeShippingThreshold: 100000 })
    expect(isShippingVariable(config)).toBe(true)
    expect(quoteShipping(10000, config).variable).toBe(true)
  })

  it('subtotal negativo se trata como 0', () => {
    const q = quoteShipping(-999, buildShippingConfig({ flatRate: 8000 }))
    expect(q.subtotal).toBe(0)
  })
})

describe('remainingForFreeShipping', () => {
  it('devuelve lo que falta para el envío gratis', () => {
    const config = buildShippingConfig({ flatRate: 8000, freeShippingThreshold: 100000 })
    expect(remainingForFreeShipping(config, { subtotal: 70000 })).toBe(30000)
  })

  it('0 cuando ya se superó el umbral', () => {
    const config = buildShippingConfig({ flatRate: 8000, freeShippingThreshold: 100000 })
    expect(remainingForFreeShipping(config, { subtotal: 100000 })).toBe(0)
  })
})
