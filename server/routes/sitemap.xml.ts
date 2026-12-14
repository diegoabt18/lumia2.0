import type { H3Event } from 'h3'
import { LEGAL_SLUGS } from '#shared/legal/content'
import { lumiaApiFetch } from '../utils/lumia-api-client'

interface SitemapEntry {
  path: string
  lastmod?: string
}

type ApiProduct = { slug: string; updatedAt?: string; createdAt?: string }

function toLastmod(raw?: string): string | undefined {
  if (!raw) return undefined
  const t = new Date(raw).getTime()
  if (Number.isNaN(t)) return undefined
  return new Date(t).toISOString().slice(0, 10)
}

async function loadAllProductEntries(event: H3Event): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = []
  const pageSize = 100
  let page = 1
  let totalPages = 1

  while (page <= totalPages) {
    const data = await lumiaApiFetch<{
      products?: ApiProduct[]
      items?: ApiProduct[]
      pagination?: { totalPages: number }
    }>(event, '/api/products', { query: { page, limit: pageSize } })

    const products = data.products?.length ? data.products : (data.items ?? [])
    if (!products.length) break

    entries.push(
      ...products.map((p) => ({
        path: `/products/${encodeURIComponent(p.slug)}`,
        lastmod: toLastmod(p.updatedAt ?? p.createdAt),
      })),
    )
    totalPages = data.pagination?.totalPages ?? page
    page++
  }

  return entries
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const siteUrl = (config.siteUrl || getRequestURL(event).origin).replace(/\/$/, '')

  const today = new Date().toISOString().slice(0, 10)
  const staticEntries: SitemapEntry[] = ['/', '/products', '/auth/login'].map((path) => ({ path }))
  const legalEntries: SitemapEntry[] = LEGAL_SLUGS.map((s) => ({ path: `/legal/${s}` }))

  let productEntries: SitemapEntry[] = []
  try {
    productEntries = await loadAllProductEntries(event)
  } catch {
    /* API offline → sitemap estático */
  }

  const entries = [...staticEntries, ...legalEntries, ...productEntries]

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    ({ path, lastmod }) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${lastmod ?? today}</lastmod>
  </url>`,
  )
  .join('\n')}
</urlset>`

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  setHeader(event, 'Cache-Control', 'public, max-age=3600, s-maxage=3600')
  return body
})
