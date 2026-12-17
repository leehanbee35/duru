import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 패키지 루트(../)의 screens/ · tokens/ · manifest.json 을 그대로 읽는다. 복사본을 만들지 않는다.
export default defineConfig({
  plugins: [react()],
  server: { fs: { allow: ['..'] } },
})
