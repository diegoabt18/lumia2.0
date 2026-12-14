import { describe, expect, it } from 'vitest'
import { orderCheckoutShippingSchema } from './order-checkout'

const valid = {
  customerName: 'Diego Pérez',
  email: 'diego@example.com',
  phone: '+57 300 1234567',
  address: 'Calle 123 #45-67',
  city: 'Bogotá',
  reference: 'Torre 2, apto 301',
  notes: 'Dejar en portería',
}

describe('orderCheckoutShippingSchema', () => {
  it('acepta un formulario completo válido', () => {
    expect(orderCheckoutShippingSchema.safeParse(valid).success).toBe(true)
  })

  it('el email es opcional (invitado con sesión)', () => {
    const { email: _email, ...withoutEmail } = valid
    expect(orderCheckoutShippingSchema.safeParse(withoutEmail).success).toBe(true)
  })

  it('rechaza nombre demasiado corto', () => {
    const res = orderCheckoutShippingSchema.safeParse({ ...valid, customerName: 'A' })
    expect(res.success).toBe(false)
  })

  it('rechaza email con formato inválido', () => {
    const res = orderCheckoutShippingSchema.safeParse({ ...valid, email: 'no-es-email' })
    expect(res.success).toBe(false)
  })

  it('rechaza teléfono con letras', () => {
    const res = orderCheckoutShippingSchema.safeParse({ ...valid, phone: 'llámame' })
    expect(res.success).toBe(false)
  })

  it('exige la referencia de entrega', () => {
    const res = orderCheckoutShippingSchema.safeParse({ ...valid, reference: '' })
    expect(res.success).toBe(false)
  })

  it('recorta espacios (trim) en los campos', () => {
    const res = orderCheckoutShippingSchema.safeParse({ ...valid, customerName: '  Ana  ' })
    expect(res.success).toBe(true)
    if (res.success) expect(res.data.customerName).toBe('Ana')
  })
})
