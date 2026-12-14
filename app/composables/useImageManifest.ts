import { createSharedComposable } from '@vueuse/core'

/**
 * Manifiesto de imágenes del CDN (opt-in). Evita el sondeo (probing) de imágenes:
 * en vez de pedir N imágenes hasta el primer 404, se lee un único `manifest.json` que
 * declara cuántas imágenes de galería tiene cada producto y cuántas numeradas cada carpeta.
 *
 * Desactivado por defecto (`NUXT_PUBLIC_IMAGE_MANIFEST_URL` vacío) → comportamiento idéntico
 * al actual (sondeo). No rompe nada: si el manifiesto no existe o falla, se cae al sondeo.
 */
export interface ImageManifest {
  version?: number
  /** slug → número de imágenes de galería secuenciales (gallery-1 … gallery-N). */
  products?: Record<string, number>
  /** carpeta numerada (home, moments…) → número de imágenes (image_1 … image_N). */
  folders?: Record<string, number>
}

const useImageManifestShared = createSharedComposable(() => {
  const config = useRuntimeConfig()
  const url = computed(() => String(config.public.imageManifestUrl || '').trim())
  const enabled = computed(() => Boolean(url.value))

  const manifest = useState<ImageManifest | null>('image-manifest', () => null)
  const loaded = useState('image-manifest-loaded', () => false)
  let inflight: Promise<void> | null = null

  async function ensureLoaded(): Promise<void> {
    if (loaded.value || !enabled.value) return
    if (inflight) return inflight
    inflight = (async () => {
      try {
        manifest.value = await $fetch<ImageManifest>(url.value, { timeout: 5_000 })
      } catch {
        manifest.value = null
      } finally {
        loaded.value = true
        inflight = null
      }
    })()
    return inflight
  }

  /** Nº de imágenes de galería del producto, o null si el manifiesto no lo cubre. */
  function galleryCount(slug: string): number | null {
    const n = manifest.value?.products?.[slug]
    return typeof n === 'number' && n >= 0 ? n : null
  }

  return { enabled, ensureLoaded, galleryCount }
})

export const useImageManifest = useImageManifestShared
