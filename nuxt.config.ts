import { fileURLToPath } from 'node:url'

const googleFontsUrl =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&display=swap'

const isProd = process.env.NODE_ENV === 'production'

/**
 * Cabeceras de seguridad (solo producción: una CSP estricta rompería HMR/devtools en dev).
 * CSP permisiva en scripts ('unsafe-inline' es obligatorio porque Nuxt inyecta scripts de
 * hidratación sin nonce), pero bloquea clickjacking, framing, base-uri y limita los orígenes
 * de red/estilos/fuentes a los que la tienda usa realmente: Google Fonts y Cloudflare Turnstile.
 * Si en el futuro se carga el SDK de Mercado Pago en el navegador, añadir sus dominios aquí.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: https:",
  "font-src 'self' https://fonts.gstatic.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "connect-src 'self' https://challenges.cloudflare.com",
  'frame-src https://challenges.cloudflare.com',
  'upgrade-insecure-requests',
].join('; ')

const securityHeaders = {
  'Content-Security-Policy': contentSecurityPolicy,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
}

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2026-07-28',

  devtools: { enabled: process.env.NODE_ENV === 'development' },

  experimental: {
    defaults: {
      nuxtLink: {
        prefetch: false,
      },
    },
  },

  modules: ['nitro-cloudflare-dev', '@pinia/nuxt', '@vueuse/nuxt', '@nuxt/eslint'],

  eslint: {
    config: {
      // Prettier gestiona el formato; ESLint solo reglas de calidad (sin solapamiento).
      stylistic: false,
    },
  },

  css: ['~/assets/css/main.css'],

  alias: {
    '#shared': fileURLToPath(new URL('./shared', import.meta.url)),
  },

  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {},
    },
  },

  typescript: {
    strict: true,
  },

  app: {
    head: {
      htmlAttrs: { lang: 'es-CO' },
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'preload',
          as: 'style',
          href: googleFontsUrl,
          onload: "this.onload=null;this.rel='stylesheet'",
        },
      ],
      noscript: [{ innerHTML: `<link rel="stylesheet" href="${googleFontsUrl}">` }],
    },
  },

  components: [
    { path: '~/components', pathPrefix: false },
    { path: '~/features/shell/components', pathPrefix: false },
    { path: '~/features/product/components', pathPrefix: false },
    { path: '~/features/checkout/components', pathPrefix: false },
    { path: '~/features/ui/components', pathPrefix: false },
    { path: '~/components/legal', pathPrefix: false },
  ],

  imports: {
    dirs: ['composables', 'features/**/composables', 'utils'],
  },

  pinia: {
    storesDirs: ['./app/features/**/stores'],
  },

  nitro: {
    preset: 'cloudflare_module',
    cloudflareDev: {
      configPath: 'wrangler.jsonc',
    },
    routeRules: {
      '/design-system': { redirect: { to: '/admin/design-system', statusCode: 301 } },
      // SWR solo en prod: en dev la caché en disco se corrompe con HMR → "Malformed data read from cache"
      ...(isProd
        ? {
            '/**': { headers: securityHeaders },
            '/': { swr: 120 },
            '/api/categories': { swr: 900 },
            '/api/products': { swr: 120 },
            '/api/products/**': { swr: 120 },
            '/api/cdn/images': { swr: 300 },
            '/products': { swr: 180 },
            '/products/**': { swr: 180 },
          }
        : {}),
    },
  },

  runtimeConfig: {
    /** Base URL del backend Fastify (ej. https://api.lumiadalistore.com). */
    apiBaseUrl: '',
    /**
     * Secreto compartido con la API (EDGE_PROXY_SECRET) para declarar la IP real del cliente.
     * En producción: `wrangler secret put NUXT_EDGE_PROXY_SECRET --env production` (nunca en vars).
     */
    edgeProxySecret: '',
    siteUrl: '',
    resendApiKey: '',
    /** Remitente Resend, ej. LUMIA <pedidos@tudominio.com> */
    resendFrom: '',
    /** Email interno para avisos de nuevos pedidos */
    orderNotifyEmail: '',
    turnstileSecretKey: '',
    mpAccessToken: '',
    mpWebhookSecret: '',
    orderNumberPrefix: 'ORD',

    public: {
      storeCurrency: 'COP',
      storeLocale: 'es-CO',
      /** IANA timezone para fechas en tienda (misma salida en SSR y navegador). */
      storeTimezone: 'America/Bogota',
      /** Top N slugs con más unidades vendidas → badge "Más vendido". */
      storeBestsellerTopN: 8,
      /** Umbral mínimo de unidades vendidas para badge "Popular". */
      storePopularMinUnits: 3,
      /** WhatsApp E.164 sin + para wa.me (ej. 573001234567). */
      whatsappPhone: '',
      /** Destino del enlace "Seguir comprando" en `/cart`. */
      cartContinueShoppingPath: '/products',
      /** Si es true, la página del carrito envía `noindex` (útil en staging). */
      cartPageNoIndex: false,
      /** Habilita registro e inicio de sesión con email/contraseña. */
      authLocalProviderEnabled: false,
      /**
       * Raíz única del CDN de imágenes (sin barra final).
       * Productos → `{imageCdnUrl}/products`, home → `/home`, etc.
       */
      imageCdnUrl: '',
      /**
       * `flat`: galería en la misma carpeta que el producto (`slug-gallery-n-variant.avif`).
       * `nested`: subcarpeta `gallery/`.
       */
      productImageGalleryLayout: 'flat' as 'flat' | 'nested',
      /**
       * URL del manifiesto de imágenes del CDN (opt-in). Vacío = desactivado (se sondea).
       * Ej.: `{imageCdnUrl}/manifest.json`. Ver scripts/generate-image-manifest.mjs.
       */
      imageManifestUrl: '',
      /** Mercado Pago Public Key para inicializar el SDK del navegador. */
      mpPublicKey: '',
      /** Cloudflare Turnstile site key. */
      turnstileSiteKey: '',
      /** Umbral COP para barra de envío gratis; 0 = oculta la barra. */
      storeFreeShippingThreshold: 0,
      /** Tarifa fija COP; 0 = envío a confirmar con el vendedor. */
      storeShippingFlatRate: 0,
      /** Máximo de imágenes hero a detectar (`home/image_1.avif` …). */
      homeHeroMaxSlides: 8,
      /** Intervalo entre slides del hero (ms). */
      homeHeroSlideIntervalMs: 5500,
      /** Máximo de imágenes en galería momentos (`moments/image_1.avif` …). */
      homeMomentsMaxImages: 12,
    },
  },
})
