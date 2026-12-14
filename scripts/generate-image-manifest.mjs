#!/usr/bin/env node
/**
 * Genera el manifiesto de imágenes del CDN (manifest.json) escaneando un clon LOCAL del
 * repositorio de imágenes (p. ej. lumiadali/lumia_images).
 *
 * Uso:
 *   node scripts/generate-image-manifest.mjs <ruta-al-repo-de-imagenes> [ruta-salida]
 *
 * Sin romper nada: el frontend solo usa el manifiesto si se define
 * NUXT_PUBLIC_IMAGE_MANIFEST_URL. Genera el archivo, cómmitealo en el repo de imágenes
 * (requiere acceso a ese repo) y apunta la variable a su URL cruda.
 *
 * Estructura esperada (confirmada por inspección):
 *   products/<slug>/<slug>-<size>.avif
 *   products/<slug>/<slug>-gallery-<n>-<size>.avif   (galería "flat", secuencial)
 *   <carpeta-numerada>/image_<n>.avif                (home, moments, …)
 */
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const NUMBERED_FOLDERS = ['home', 'moments', 'history']

function listDir(dir) {
  try {
    return readdirSync(dir)
  } catch {
    return []
  }
}

function isDir(p) {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

function countGallery(productDir, slug) {
  const files = new Set(listDir(productDir))
  // Soporta layout "flat" (archivo en la carpeta) y "nested" (subcarpeta gallery/).
  const nested = new Set(listDir(join(productDir, 'gallery')))
  let n = 0
  for (let i = 1; i <= 50; i++) {
    const flatHit = [...files].some((f) => f.startsWith(`${slug}-gallery-${i}-`))
    const nestedHit = [...nested].some((f) => f.includes(`-gallery-${i}-`))
    if (flatHit || nestedHit) n = i
    else break
  }
  return n
}

function countNumbered(folderDir) {
  const files = new Set(listDir(folderDir))
  let n = 0
  for (let i = 1; i <= 100; i++) {
    const hit = [...files].some((f) => f.startsWith(`image_${i}.`))
    if (hit) n = i
    else break
  }
  return n
}

function main() {
  const repoRoot = process.argv[2]
  if (!repoRoot) {
    console.error('Uso: node scripts/generate-image-manifest.mjs <ruta-al-repo-de-imagenes> [salida]')
    process.exit(1)
  }
  const root = resolve(repoRoot)
  const outPath = resolve(process.argv[3] || join(root, 'manifest.json'))

  const products = {}
  const productsRoot = join(root, 'products')
  for (const slug of listDir(productsRoot)) {
    const dir = join(productsRoot, slug)
    if (!isDir(dir)) continue
    products[slug] = countGallery(dir, slug)
  }

  const folders = {}
  for (const name of NUMBERED_FOLDERS) {
    const dir = join(root, name)
    if (!isDir(dir)) continue
    const count = countNumbered(dir)
    if (count > 0) folders[name] = count
  }

  const manifest = { version: 1, products, folders }
  writeFileSync(outPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  console.log(`Manifiesto escrito en ${outPath}`)
  console.log(`  productos: ${Object.keys(products).length}, carpetas numeradas: ${Object.keys(folders).length}`)
}

main()
