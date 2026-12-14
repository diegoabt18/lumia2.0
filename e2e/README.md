# Pruebas E2E (Playwright)

Arranca el dev server de Nuxt (`npm run dev`) y prueba los flujos públicos en Chromium.

```bash
npx playwright install chromium   # una vez
npm run e2e
```

## Qué se cubre (sin servicios externos)

- Render de la home (layout, título).
- Estado vacío del checkout y enlace al catálogo.
- Carga de la página de carrito.
- Render de una página legal.
- `robots.txt` bloquea `/admin/`, `/checkout`, `/thank-you` (valida la Fase 3).
- `sitemap.xml` responde como XML válido.

Las páginas de catálogo usan `useAsyncData` con *fallback*, por lo que estos tests son
resilientes a una API caída y **no necesitan mocks**.

## Qué NO se cubre y por qué (requiere servicios/credenciales reales)

| Flujo | Bloqueo |
|-------|---------|
| **Login / cuenta / favoritos** | Autenticación **solo Google OAuth** (`authLocalProviderEnabled: false`). Automatizarlo exige credenciales reales de Google; no se automatiza el login contra un proveedor externo. |
| **Checkout (envío real del pedido)** | Requiere el **backend Lumia** creando pedidos reales y **Cloudflare Turnstile** (anti-bot, no se puede resolver/evitar). El checkout real **no** se declara probado. |
| **Datos de catálogo reales** | Dependen de `NUXT_API_BASE_URL`. Los tests no asumen datos concretos. |

### Para cubrir estos flujos en el futuro

1. **Turnstile:** usar las *test keys* públicas de Cloudflare en el entorno de pruebas
   (`NUXT_PUBLIC_TURNSTILE_SITE_KEY` de prueba + secret de prueba en el backend) para que el
   widget pase sin interacción.
2. **Backend:** un entorno de staging del Server con datos sembrados, o mocks a nivel de las
   rutas Nitro `/api/*` (no basta `page.route`, porque el SSR hace fetch en servidor).
3. **OAuth:** una cuenta de pruebas dedicada o un *bypass* de login solo-staging; nunca
   credenciales reales de producción.
