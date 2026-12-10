/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  test: {
    // Unit tests only; the Playwright browser tests live in playwright/.
    include: ['src/**/*.test.ts'],
  },
})
