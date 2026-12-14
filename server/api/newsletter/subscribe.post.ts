import { proxyToLumiaApi } from '../../utils/lumia-api-client'
import { checkRateLimit } from '../../utils/rate-limit'

export default defineEventHandler(async (event) => {
  // Endpoint público de escritura: límite best-effort por IP (Cloudflare) además del backend.
  checkRateLimit(event, 'newsletter:subscribe', { max: 5, windowMs: 60_000 })
  return proxyToLumiaApi(event)
})
