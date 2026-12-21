import { defineConfig } from "@playwright/test";

// Tests run against the production build served by `vite preview`.
// Set PW_CHANNEL=msedge (or chrome) to use an installed browser instead of
// downloading Playwright's Chromium.
const PORT = 4173;

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  // One retry absorbs browser start-up contention; a retried pass is reported
  // as "flaky" so it stays visible.
  retries: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
  },
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
