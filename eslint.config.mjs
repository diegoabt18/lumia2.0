// Config ESLint (flat) generada por @nuxt/eslint + desactivación de reglas de formato
// (eslint-config-prettier) para que Prettier sea la única fuente de formato.
import withNuxt from './.nuxt/eslint.config.mjs'
import eslintConfigPrettier from 'eslint-config-prettier'

export default withNuxt(
  {
    ignores: ['.nuxt/**', '.output/**', '.wrangler/**', 'node_modules/**', 'worker-configuration.d.ts'],
  },
  {
    rules: {
      // La opcionalidad de los props se expresa con TypeScript (`?`); exigir un valor por
      // defecto además sería redundante y obligaría a inventar defaults. Criterio del proyecto.
      'vue/require-default-prop': 'off',
      // Variables/args intencionadamente sin usar se marcan con prefijo `_`.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  eslintConfigPrettier,
)
