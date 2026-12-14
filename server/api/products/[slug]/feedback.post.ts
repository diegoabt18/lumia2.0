import { proxyToLumiaApi } from '../../../utils/lumia-api-client'
import { checkRateLimit } from '../../../utils/rate-limit'

export default defineEventHandler(async (event) => {
  // Endpoint público de escritura (reseñas): límite best-effort por IP (Cloudflare) + backend.
  checkRateLimit(event, 'product:feedback', { max: 10, windowMs: 60_000 })
  return proxyToLumiaApi(event)
})
