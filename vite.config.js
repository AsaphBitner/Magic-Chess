import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Keep flag images as separate files, loaded only when shown, instead of
    // inlining all ~270 of them into the stylesheet.
    assetsInlineLimit: (file) => (file.includes('flag-icons') ? false : undefined),
  },
})
