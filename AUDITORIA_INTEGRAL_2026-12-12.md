# Auditoría Integral — Lumia 2.0

**Fecha:** 2026-12-12
**Alcance:** Frontend público Nuxt 4 + proxy Nitro sobre Cloudflare Workers (`D:\Proyectos programacion\lumia2.0`).
**Método:** inspección de código real + pruebas ejecutadas (typecheck, build de producción, `npm audit`). **No se modificó ningún archivo.**

> Limitación importante: la auditoría **funcional dinámica** (Fase 2) y **visual/UX en vivo** (Fase 3) no se pudieron ejecutar porque la app depende de la API externa Lumia (`https://api.lumiadalistore.com`) y de credenciales OAuth/Turnstile que no están disponibles en este entorno. Lo marcado como funcional se basa en análisis estático del flujo de código, no en clics reales. Ver §J criterios de aceptación.

---

## A. Resumen ejecutivo

Lumia 2.0 es un **frontend e-commerce de velas artesanales** bien estructurado: Nuxt 4 + Vue 3 + TypeScript strict + Tailwind 3 + Pinia, desplegado en Cloudflare Workers, actuando como **proxy transparente** hacia un backend Fastify/MongoDB (`Server`) que concentra la lógica de negocio, RBAC y persistencia. La administración real vive en otro proyecto (Lumia Admin); este repo solo expone el POS y rutas públicas.

**Nivel de madurez: medio-alto para un frontend, con lagunas de "producción".** La arquitectura es limpia y coherente (separación `app/` / `server/` / `shared/`, features por dominio, design tokens, SSR consciente). El modelo de seguridad es correcto en su diseño: **toda autorización se re-valida en el backend**, los guards de frontend solo ocultan UI, y el acceso a pedidos es por token. Sin embargo hay defectos concretos que impiden calificarlo de "listo para producción profesional":

- **1 bug funcional serio** (clave de idempotencia de checkout compartida entre todos los visitantes en SSR).
- **1 vulnerabilidad de SSRF** en el endpoint de imágenes CDN (`base` sin validar).
- **1 vector de inyección** en JSON-LD (serialización sin escapar en `innerHTML`).
- **Dependencias con 36 vulnerabilidades** (5 críticas, 16 altas) reportadas por `npm audit`.
- **typecheck falla** (3 errores reales + tipos de Node).
- **Ausencia total de cabeceras de seguridad** (CSP, X-Frame-Options, HSTS…).
- **Sin tests, sin lint, sin CI**; utilidades de rate-limit y `requireAdmin` escritas pero **nunca usadas** (código muerto).

El build de producción **compila correctamente**. Varios hallazgos del audit previo (ratings sintéticos, consistencia canonical/OG) parecen **ya resueltos**.

---

## B. Inventario

### Tecnologías
| Capa | Detalle |
|------|---------|
| Framework | Nuxt `^4.5.1`, Vue 3, Vue Router (vía Nuxt) |
| Lenguaje | TypeScript `~5.9.3` (strict) |
| Estilos | Tailwind `~3.4.19`, PostCSS, autoprefixer |
| Estado | Pinia `^4.0.2` (carrito, categorías) + `useState` (auth, settings) |
| Validación | Zod `^3.25.76`, `@vee-validate/zod` |
| Runtime | Nitro preset `cloudflare_module` (Workers) |
| Deploy | Wrangler `^4.115.0` (`lumia2` dev / `applumia2` prod) |
| Backend | API externa Fastify/MongoDB (proxy transparente) |
| Imágenes | GitHub raw CDN (`raw.githubusercontent.com/lumiadali/lumia_images`) |
| Pagos | Mercado Pago (claves en runtimeConfig) + pago manual acordado |
| Correo | Resend | Node | `>=24.11` |

### Páginas (17)
`/` · `/products` · `/products/[slug]` · `/categorias/[category]` · `/categorias/[category]/[subcategory]` · `/cart` · `/checkout` · `/thank-you` + `/thank-you/[orderNumber]` · `/account` · `/account/favorites` · `/account/orders` + `/account/orders/[id]` · `/auth/login` · `/legal/[slug]` · `/admin/pos` · `/admin/design-system`.

### Endpoints server (proxy Nitro, ~55)
Auth (Google OAuth, me, permissions, sessions, logout), cart, categories, products (+feedback), orders (create/quote/cancel/mine/by-number/view), payments (manual), account (favorites, preferences), notifications, newsletter, store settings, cdn/images, health, admin/pos/*, admin/orders/[id]/payments, robots.txt, sitemap.xml.

### Módulos funcionales
Catálogo + filtros/orden/paginación · PDP con galería/lightbox/variantes/stock · Carrito (invitado + sincronización) · Checkout (invitado + Google, Turnstile, idempotencia) · POS admin · Cuenta (pedidos, favoritos, preferencias) · Notificaciones · Newsletter · Legal · SEO (sitemap/robots/JSON-LD).

---

## C. Bugs y errores

### BUG-01 · Clave de idempotencia de checkout compartida en SSR — **P1**
- **Archivo:** `app/pages/checkout/index.vue:253-255`
- **Código:** `useState('checkout-idempotency-key', () => import.meta.client ? crypto.randomUUID() : 'ssr-checkout-key')`
- **Reproducción:** cargar `/checkout` con SSR activo (primer acceso). `useState` serializa el valor del servidor (`'ssr-checkout-key'`) en el payload; al hidratar, el cliente **no** vuelve a ejecutar la factory, así que la primera creación de pedido se envía con `Idempotency-Key: ssr-checkout-key`.
- **Resultado actual:** **todos los visitantes** comparten la misma clave en su primer pedido. Si el backend aplica idempotencia por clave (con o sin scope de usuario), pedidos legítimos distintos pueden ser rechazados/deduplicados como duplicados.
- **Esperado:** clave única por intento de pedido, generada de forma segura también en el primer submit tras SSR.
- **Impacto:** pérdida silenciosa de pedidos / colisiones. Es el hallazgo #1 del audit previo, **aún presente**.
- **Solución recomendada:** generar la clave en `onMounted`/`onSubmit` del lado cliente (no como valor SSR hidratado), p. ej. inicializar a `null` y asignar `crypto.randomUUID()` en el primer envío si está vacía.

### BUG-02 · typecheck falla (3 errores reales) — **P2**
- **Pruebas:** `npm run typecheck` → **exit 2**.
- **Evidencia:**
  - `app/components/home/HomeHero.vue:10` — `TS2322: 'string | undefined' no asignable a 'string'`.
  - `app/pages/cart/index.vue:264` — `TS2345: useHead` con `meta` tipado como `Record<string,string>[]` incompatible con `ReactiveHead` (falta `charset`).
  - `nuxt.config.ts:1,6,12` — `Cannot find module 'node:url'` / `Cannot find name 'process'` → falta `@types/node` en devDependencies / `tsconfig`.
- **Impacto:** el "strict mode" no está realmente verde; regresiones de tipos pasan desapercibidas; `cf:deploy` no corre typecheck pero el CI futuro lo bloquearía.
- **Solución:** tipar el prop/valor en HomeHero, corregir el objeto `meta` del carrito, añadir `@types/node` y `types:['node']` en `tsconfig`.

### BUG-03 · Filtro "solo promociones" limitado a 100 productos — **P2**
- **Archivo:** `app/pages/products/index.vue:446,500,508-510` (y `useAsyncData('catalog-snapshot', limit:100)`).
- **Causa:** el backend no soporta el filtro `promo`; el frontend trae un lote de `limit: 100` y filtra con `hasActivePromotion` en cliente.
- **Resultado actual:** si el catálogo supera 100 productos, las promociones de la posición >100 **no aparecen** al activar el filtro.
- **Esperado:** filtrado de promociones completo y server-side, o paginación real del subconjunto promocional.
- **Impacto:** depende del tamaño del catálogo (hoy probablemente bajo → P2; crítico si crece). Hallazgo #7 del audit previo, **presente**.
- **Solución:** añadir soporte `promo` en la API, o paginar el barrido en cliente hasta `totalPages`.

### BUG-04 · Rate limiting escrito pero nunca aplicado — **P2** (también seguridad, ver D)
- **Archivo:** `server/utils/rate-limit.ts` (definido) — **0 usos** en todo `server/`.
- **Resultado:** ningún endpoint de escritura del frontend (newsletter, feedback, orders/create, cart) tiene limitación de abuso en la capa Worker. Se confía 100% en el backend.
- **Nota adicional:** el diseño usa `getRequestIP(event, { xForwardedFor: true })`, que en Cloudflare Workers es **spoofable** por el cliente (la IP de confianza es `cf-connecting-ip`). Si se activara tal cual, sería evadible.

---

## D. Seguridad (OWASP)

### SEC-01 · SSRF en `/api/cdn/images` vía `base` sin validar — **P1/P2**
- **Archivo:** `server/api/cdn/images.get.ts:13-15` → `#shared/cdn-images/numbered-images.ts:26,45`
- **Evidencia:** `cdnRoot = (typeof query.base === 'string' && query.base.trim()) || resolveImageCdnUrl(...)`. `base` **no** se valida contra ninguna allowlist. Luego `discoverNumberedImages`/`discoverFixedImage` hacen `fetch(url, { method: 'HEAD' })` contra `{base}/{folder}/image_n.avif`.
- **Reproducción:** `GET /api/cdn/images?folder=home&base=http://interno.local:8080` → el Worker emite peticiones HEAD a un host elegido por el atacante. El resultado (`url` incluida sólo si `res.ok`) es un **oráculo booleano** → escaneo de puertos/hosts ciego.
- **Impacto:** SSRF ciega con oráculo. Cloudflare limita egress a metadatos internos, pero sigue sirviendo para sondear servicios alcanzables y abusar del Worker como proxy. Hallazgo #4 del audit previo, **presente**.
- **Solución:** ignorar `base` del cliente y usar siempre el CDN configurado, o validar `base` contra una allowlist de orígenes (`raw.githubusercontent.com/lumiadali/...`). Validar también `file`/`folder` contra traversal.

### SEC-02 · JSON-LD serializado en `innerHTML` sin escapar — **P2**
- **Archivos:** `app/pages/products/[slug].vue:644` y `app/pages/index.vue:62`.
- **Evidencia:** `script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(jsonLd) }]`. En la PDP `jsonLd.name = p.name` y `description = p.description` (datos de producto). `JSON.stringify` **no** escapa `<`, `>` ni `</script>`.
- **Impacto:** si un nombre/descated de producto contiene `</script><script>…`, rompe el `<script>` y ejecuta → **XSS almacenado** (requiere control del contenido del producto, p. ej. admin comprometido o import de datos no confiable). La home es estática (sin riesgo). Hallazgo #2 del audit previo, **presente**.
- **Solución:** escapar `<`/`>`/`&`/`\u2028`/`\u2029` antes de inyectar, o usar la vía segura de unhead para `ld+json`.

### SEC-03 · Ausencia total de cabeceras de seguridad HTTP — **P2**
- **Evidencia:** `grep` en `server/`, `nuxt.config.ts` y `.output/public/_headers` → **no hay** `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Strict-Transport-Security`, `Referrer-Policy`, `Permissions-Policy`. `_headers` solo define cache de `/_nuxt/*`.
- **Impacto:** sin defensa en profundidad frente a clickjacking, sniffing MIME y (crítico dado SEC-02) sin CSP que mitigue XSS. HSTS ausente en un sitio de pagos.
- **Solución:** añadir `routeRules` con `headers` en `nuxt.config.ts` o reglas en `_headers`/plugin Nitro con una CSP razonable (permitiendo Google Fonts, Turnstile, Mercado Pago).

### SEC-04 · Dependencias vulnerables — **P1**
- **Prueba:** `npm audit` → **36 vulnerabilidades (5 críticas, 16 altas, 14 moderadas, 1 baja)**.
- **Destacadas:** `zod <4.6.6` (DoS por memoria, *no fix* porque el proyecto usa 3.x y `@vee-validate/zod` arrastra una versión vulnerable), `ws 8.0.0–8.22.2` (DoS, alta, con fix).
- **Impacto:** superficie de DoS y dependencias desactualizadas en cadena transitiva.
- **Solución:** `npm audit fix` para lo que tenga arreglo; evaluar actualización de `zod`/`@vee-validate/zod`; revisar manualmente críticas restantes. **No** aplicar `--force` sin verificar regresiones.

### Aspectos de seguridad CORRECTOS (no cambiar)
- Autorización **re-validada en backend** en cada petición; guards de frontend (`middleware/admin.ts`, `pos.ts`, `useAuth.can`) solo ocultan UI (documentado y correcto).
- `require-admin.ts` consulta `/api/auth/me` + `/api/auth/permissions` server-side (aunque hoy está **sin uso**, ver TD-01).
- `/api/admin/[...]` responde **404** por defecto; solo POS está expuesto explícitamente.
- Acceso a pedidos por **accessToken** (`/thank-you?token=`), no por número adivinable.
- Reenvío de IP real sólo con **secreto compartido** (`x-lumia-proxy-secret`) y `cf-connecting-ip` (no spoofable).
- Cookies con dominio compartido apex/www calculado server-side; checkout con Turnstile + aceptación de términos + validación Zod.
- `.env` y `.dev.vars` **correctamente en `.gitignore`**; no hay secretos versionados.

---

## E. UX/UI

> Evaluación estática (no se renderizó la app en vivo). El sistema de diseño es sólido: tokens en `shared/design-system`, página de referencia `/admin/design-system`, tipografía Cormorant Garamond + DM Sans, paleta "lumia-*" coherente, estados responsive muy trabajados (clases `sm:`/`lg:`, barra fija móvil con `safe-area-inset`).

- **UX-01 (P3):** el carrito (`cart/index.vue:264`) tiene `meta` mal tipado en `useHead` (ver BUG-02) — funcional pero frágil.
- **UX-02 (P3):** `robots.txt` no incluye `Disallow: /checkout` ni `/admin`; el checkout sí envía `noindex` por meta, pero conviene coherencia.
- **UX-03 (P4):** verificar contraste de textos con opacidades bajas (`text-lumia-ink/45`, `/50`) frente a WCAG AA — varios labels uppercase a 10–11px podrían no alcanzar 4.5:1. Requiere comprobación en vivo.
- **Positivo:** estados vacíos (carrito vacío, catálogo), de carga (`pending`), y de error presentes; galería con lightbox; stepper de cantidad; breadcrumbs.

---

## F. Rendimiento

- **Bundle cliente:** mayor chunk 82 KB, total build **1.32 MB / 436 KB gzip** (razonable para e-commerce).
- **Positivo:** `NuxtLink prefetch: false` global (menos JS especulativo), SWR en prod para `/`, `/api/products`, `/products/**`, caché en memoria por Worker con deduplicación (`memory-cache.ts`), fuentes con `preload`+`onload` async.
- **PERF-01 (P3):** `discoverNumberedImages` hace **N peticiones HEAD secuenciales** (hasta `max`) por carpeta para descubrir imágenes → latencia acumulada en hero/galería. Considera un manifiesto/índice de imágenes en vez de sondeo. (Hallazgo #8 del audit previo, en su variante servidor.)
- **PERF-02 (P3):** sitemap recorre **todo** el catálogo paginado de 100 en 100 en cada request (cache 1h mitiga). OK por ahora.
- **PERF-03 (P4):** `catalog-snapshot` de 100 productos se descarga aunque no se filtre por promo.

---

## G. Funcionalidades faltantes (mejoras, NO bugs)

1. **Soporte `promo` server-side** en la API (resuelve BUG-03 de raíz).
2. **Rate limiting efectivo** en endpoints de escritura (activar `rate-limit.ts` con `cf-connecting-ip`, o confirmar que el backend lo cubre).
3. **Datos estructurados ampliados:** `BreadcrumbList`, `Organization` con logo, reseñas visibles también a no-logueados si procede.
4. **Cabeceras de seguridad + CSP** (SEC-03).
5. **Infra de calidad:** ESLint + Prettier + Vitest (unit de `shared/pricing`, `shared/schemas`) + Playwright (checkout E2E) + CI que corra typecheck/build/audit.
6. `sitemap.xml` con `lastmod` real por producto (hoy usa la fecha de hoy para todos).

---

## H. Deuda técnica

- **TD-01 (P3):** código muerto — `server/utils/require-admin.ts` (0 usos) y `server/utils/rate-limit.ts` (0 usos). O se integran o se eliminan. Hallazgo #9 del audit previo.
- **TD-02 (P2):** `@types/node` ausente rompe typecheck de `nuxt.config.ts`; strict mode no está realmente garantizado.
- **TD-03 (P3):** ausencia de tests/lint/CI (hallazgo #14, confirmado) → regresiones silenciosas.
- **TD-04 (P4):** `.dev.vars.example` / `.env.example` / README conviven con muchos docs `LUMI_*` en el repo padre; verificar que la documentación del módulo esté al día (hallazgo #10).
- **Nota:** `turnstileSecretKey`, `mpAccessToken`, `mpWebhookSecret`, `resendApiKey` están en `runtimeConfig` pero **no se usan** en este repo (los consume el backend). Si de verdad no se usan aquí, documentarlo para evitar confusión sobre dónde se validan.

---

## I. Matriz de prioridades

| ID | Hallazgo | Prioridad | Tipo |
|----|----------|-----------|------|
| BUG-01 | Idempotency key compartida en SSR | **P1** | Funcional |
| SEC-04 | 36 vulns de dependencias (5 críticas) | **P1** | Seguridad |
| SEC-01 | SSRF en `/api/cdn/images` (`base`) | **P1/P2** | Seguridad |
| SEC-02 | JSON-LD XSS por `innerHTML` sin escapar | **P2** | Seguridad |
| SEC-03 | Sin cabeceras de seguridad / CSP | **P2** | Seguridad |
| BUG-02 | typecheck falla (3 errores) | **P2** | Técnico |
| BUG-03 | Filtro promo limitado a 100 | **P2** | Funcional |
| BUG-04 | Rate limit inexistente/ spoofable | **P2** | Seguridad |
| TD-02 | Falta `@types/node` | **P2** | Deuda |
| PERF-01 | Sondeo HEAD secuencial de imágenes | **P3** | Rendimiento |
| TD-01 | Código muerto (require-admin, rate-limit) | **P3** | Deuda |
| TD-03 | Sin tests/lint/CI | **P3** | Deuda |
| UX-01/02 | meta carrito, robots | **P3** | UX |
| UX-03 | Contraste WCAG por verificar | **P4** | UX/A11y |
| PERF-02/03 | sitemap/snapshot | **P4** | Rendimiento |

**Sin hallazgos P0** (la app compila y despliega; no hay rotura total ni exposición de secretos).

---

## J. Plan de acción (por fases, sin implementar aún)

### Fase 1 — Seguridad y correctness crítica (P1)
1. **BUG-01** idempotency key: generar en cliente en el submit. *Aceptación:* dos pedidos desde sesiones distintas nunca comparten `Idempotency-Key`; verificable en Network.
2. **SEC-01** SSRF: eliminar/allowlist de `base`. *Aceptación:* `?base=` externo devuelve 400 o se ignora; test unit del handler.
3. **SEC-04** dependencias: `npm audit fix` + revisión de críticas. *Aceptación:* 0 críticas; altas justificadas o resueltas; build verde.
- *Dependencias/riesgo:* SEC-01 y BUG-01 son cambios locales de bajo riesgo. SEC-04 requiere re-test de build + typecheck tras actualizar.

### Fase 2 — Robustez (P2)
4. **BUG-02 + TD-02** typecheck: `@types/node`, tipos HomeHero y meta carrito. *Aceptación:* `npm run typecheck` exit 0.
5. **SEC-02** escapar JSON-LD. *Aceptación:* producto con nombre `</script>` no rompe el DOM (test de render SSR).
6. **SEC-03** cabeceras + CSP vía `routeRules`. *Aceptación:* respuesta incluye CSP/XFO/XCTO/HSTS; la tienda sigue cargando fuentes, Turnstile y MP.
7. **BUG-03** filtro promo server-side (coordinar con backend) o barrido paginado.
8. **BUG-04** activar rate-limit con `cf-connecting-ip` **o** documentar que lo cubre el backend.
- *Dependencia:* BUG-03 y parte de BUG-04 dependen del equipo backend.

### Fase 3 — Calidad y evolución (P3/P4)
9. ESLint + Prettier + Vitest (`shared/pricing`, `shared/schemas`, handlers server) + Playwright (checkout) + CI (typecheck/build/audit). 
10. Limpiar código muerto (TD-01) tras decidir si rate-limit se activa.
11. PERF-01 (manifiesto de imágenes), sitemap `lastmod` real, contraste WCAG, `robots` coherente.

---

## Pruebas ejecutadas (evidencia real)

| Prueba | Comando | Resultado |
|--------|---------|-----------|
| Type checking | `npm run typecheck` | ❌ **exit 2** (3 errores + tipos Node) |
| Build producción | `npm run build` | ✅ **exit 0**, 1.32 MB / 436 KB gzip |
| Auditoría deps | `npm audit` | ❌ **36 vulns** (5 crit / 16 high) |
| Lint | — | ⚠️ No existe configuración |
| Tests unit/integ/E2E | — | ⚠️ No existe infraestructura |
| Funcional en vivo (Fase 2) | — | ⚠️ No ejecutable: requiere API Lumia + OAuth |
| Visual/UX en vivo (Fase 3) | — | ⚠️ No ejecutable: requiere backend + datos |

---

*No se ha modificado ningún archivo del proyecto. A la espera de aprobación para implementar las correcciones, empezando por la Fase 1.*
