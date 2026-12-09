/// <reference types="vitest/config" />
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { aiPlugin } from './server/aiPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), aiPlugin()],
  test: {
    // Unit tests only; the Playwright browser tests live in playwright/.
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
})
