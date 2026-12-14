# Accesibilidad (WCAG 2.2 AA)

Auditoría ejecutada con **axe-core 4.14** (tags `wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa`)
sobre la app renderizada (dev server) + comprobaciones manuales de teclado y landmarks.
Test reproducible: `e2e/a11y.spec.ts` (`npx playwright test e2e/a11y.spec.ts`).

Páginas auditadas: `/`, `/products`, `/cart`, `/checkout`, `/legal/terms`.

## Corregido en esta fase

| Incumplimiento | Impacto | WCAG | Solución |
|----------------|---------|------|----------|
| `select-name`: `<select>` de orden (escritorio) sin nombre accesible | crítico | 4.1.2 | `aria-label="Ordenar catálogo"` en `app/pages/products/index.vue` |
| `label-content-name-mismatch`: enlace de tarjeta con `aria-label="Ver X"` sobre imagen | serio | 2.5.3 | Quitado el `aria-label` redundante del enlace; el `alt` de la imagen nombra el enlace y coincide con el texto visible (`ProductCardPremium.vue`) |
| `role-img-alt` (regresión evitada) | serio | 1.1.1 | Se mantiene `alt` = nombre del producto en la imagen de la tarjeta |

Landmarks correctos (`banner`, `navigation`, `main`, `contentinfo`), formularios del checkout con
`<label for>` asociados, botón de carrito con `aria-label`, y anillo de foco visible al navegar con
teclado (clases `focus-visible:outline` en los botones base).

## Backlog abierto: contraste de color (`color-contrast`, serio, WCAG 1.4.3)

Es un problema **sistémico de la paleta**: el texto atenuado se construye con utilidades de opacidad
sobre `lumia-ink`, y por debajo de ~70 % no alcanza 4.5:1 sobre los fondos claros de la tienda.

Medición real (home, sobre fondo claro):

| Utilidad | Ratio actual | Mínimo AA | Nº aprox. |
|----------|--------------|-----------|-----------|
| `text-lumia-ink/30` | 1.80 | 4.5 | 1 |
| `text-lumia-ink/45` | 2.45 | 4.5 | 10 |
| `text-lumia-ink/50` | 2.76 | 4.5 | 9 |
| `text-lumia-ink/60` | 3.79 | 4.5 | 5 |
| `text-lumia-cream/45–50` (footer oscuro) | 3.80–4.33 | 4.5 | pocas |

**Remediación recomendada** (pendiente de decisión de diseño, por afectar a la identidad visual):

1. Elevar el texto atenuado significativo a opacidades AA: `/30→/60`(solo texto grande) y, para texto
   normal, `/45,/50,/60 → /70` (y `/75` donde deba ser legible con holgura). Verificar que `/70`
   alcanza ≥4.5:1 en los fondos reales antes de aplicar.
2. En el footer oscuro, subir `text-lumia-cream/45–50 → /70`.
3. Alternativa de menor cambio superficial: oscurecer el token `lumia-ink` lo justo para que las mismas
   opacidades cumplan (afecta a TODO el texto ink; requiere revisión visual completa).

No se aplica automáticamente porque cambiar la escala de opacidad del texto atenuado en toda la app es
un **cambio de tokens de diseño** (AGENTS.md §6/§10) con impacto visual que debe aprobar el responsable
de la marca. El test `e2e/a11y.spec.ts` deja pasar `color-contrast` (documentado) y bloquea el resto.

Decoración puramente estética (sin texto) puede quedar por debajo del umbral sin incumplir.
