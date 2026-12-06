import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 1,
  timeout: 90_000,
  reporter: "list",
  use: {
    baseURL: process.env.SAFESKIN_TEST_URL ?? "http://127.0.0.1:3100",
    trace: "retain-on-failure",
  },
  webServer: process.env.SAFESKIN_TEST_URL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100/api/health",
    reuseExistingServer: false,
    timeout: 30_000,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
