import { resolveCdnFolderBase, buildNumberedImageUrl } from '#shared/cdn-images/numbered-images'

// La raíz del CDN la resuelve el servidor desde su configuración; el cliente no la envía
// (ver server/api/cdn/images.get.ts — evita SSRF).
async function fetchCdnUrls(folder: string, opts: { max?: number; file?: string } = {}): Promise<string[]> {
  const res = await $fetch<{ urls: string[] }>('/api/cdn/images', {
    query: {
      folder,
      max: opts.max,
      file: opts.file,
    },
  }).catch(() => ({ urls: [] as string[] }))
  return res.urls ?? []
}

export async function discoverHomeHeroSlides(_imageCdnUrl: string, maxSlides = 8): Promise<string[]> {
  return fetchCdnUrls('home', { max: maxSlides })
}

export async function discoverMomentsGalleryImages(_imageCdnUrl: string, maxImages = 12): Promise<string[]> {
  return fetchCdnUrls('moments', { max: maxImages })
}

export async function discoverBrandHistoryImage(_imageCdnUrl: string): Promise<string | null> {
  const urls = await fetchCdnUrls('history', { file: 'image.avif' })
  return urls[0] ?? null
}

export { resolveCdnFolderBase, buildNumberedImageUrl }
