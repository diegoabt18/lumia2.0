/**
 * Serializa datos JSON-LD para inyectarlos de forma segura en `<script type="application/ld+json">`.
 *
 * `JSON.stringify` NO escapa `<`, `>` ni `&`, así que un valor de producto (nombre, descripción)
 * que contenga `</script>` rompería la etiqueta y permitiría XSS almacenado. Escapamos esos
 * caracteres como secuencias unicode (siguen siendo JSON válido) y los separadores de línea
 * U+2028 / U+2029 por seguridad defensiva.
 */
const ESCAPE_MAP: Record<string, string> = {
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026',
  ' ': '\\u2028',
  ' ': '\\u2029',
}

export function serializeJsonLd(data: unknown): string {
  let json = JSON.stringify(data)
  for (const char of Object.keys(ESCAPE_MAP)) {
    json = json.split(char).join(ESCAPE_MAP[char])
  }
  return json
}
