import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the build works from any static host or sub-path.
export default defineConfig({
  base: './',
  // old phones and in-app browsers included
  build: { target: ['es2019', 'chrome87', 'safari14'], cssTarget: ['chrome87', 'safari14'] },
  plugins: [react()],
})
