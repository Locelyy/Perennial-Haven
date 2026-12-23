import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

/**
 * End-to-end tests run against the production build (`vite preview`), so they see what Netlify serves.
 * The Netlify Functions are not served there: browser tests fake them, e2e/payment-api.spec.ts calls the
 * payment functions directly with Midtrans faked (no test reaches Midtrans), and e2e/feedback-api.spec.ts
 * calls the review, contact and admin functions against a local Netlify Blobs server.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Software WebGL is CPU-heavy; more browsers at once only slow each page down.
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // The Chrome installed on this machine. To use Playwright's own build instead:
    // `npx playwright install chromium`, then run with PLAYWRIGHT_CHANNEL=chromium.
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
    // Software WebGL, so the Three.js viewers render in headless runs and on CI.
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
    // Petals and reveal animations stay still, which keeps runs fast and repeatable;
    // e2e/motion.spec.ts covers the animated path.
    reducedMotion: 'reduce',
  },
  projects: [
    { name: 'api', testMatch: /-api\.spec\.ts/ },
    { name: 'desktop', testIgnore: /-api\.spec\.ts/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', testIgnore: /-api\.spec\.ts/, use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
