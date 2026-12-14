import { defineConfig, devices } from '@playwright/test'

/**
 * E2E con Playwright. Arranca el dev server de Nuxt y prueba los flujos públicos que NO
 * dependen de servicios externos (render de páginas, estados vacíos, SEO).
 *
 * NO cubierto (requiere servicios/credenciales reales — ver e2e/README.md):
 * - Login (solo Google OAuth) · Turnstile (anti-bot) · checkout real contra el backend.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
