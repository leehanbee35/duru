import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  /* GitHub Pages(https://<user>.github.io/duru/)에 올릴 때 하위 경로. 로컬 dev는 '/'. */
  base: process.env.GH_PAGES ? '/duru/' : '/',
  plugins: [react()],
})
