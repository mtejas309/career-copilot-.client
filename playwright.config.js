import { defineConfig } from '@playwright/test'

const baseURL = 'http://localhost:5174'
export default defineConfig({
  timeout: 15000,
  testDir: './tests/e2e',
  use: { actionTimeout: 6000, baseURL, channel: 'chrome', reducedMotion: 'reduce' },
  webServer: {
    command: 'npm run dev -- --port 5174 --strictPort',
    url: baseURL,
    env: { VITE_API_URL: baseURL + '/api', VITE_AUTH_ENCRYPTION_ENABLED: 'true' },
  },
})
