import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// JSX goes through GameHub's runtime (src/shared/jsx/), which swaps every emoji
// for a drawn icon before React puts it on screen.
const jsxDir = fileURLToPath(new URL('./src/shared/jsx/', import.meta.url))

export default defineConfig({
  plugins: [react({ jsxImportSource: '@gamehub' })],
  resolve: {
    alias: [
      { find: /^@gamehub\/jsx-runtime$/, replacement: jsxDir + 'jsx-runtime.js' },
      { find: /^@gamehub\/jsx-dev-runtime$/, replacement: jsxDir + 'jsx-dev-runtime.js' },
    ],
  },
})
