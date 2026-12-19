import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./scripts/browser",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  outputDir: process.env.PLAYWRIGHT_OUTPUT_DIR || "./playwright-results",
  use: {
    baseURL: "http://127.0.0.1:3178",
    browserName: "chromium",
    channel: process.env.PLAYWRIGHT_CHANNEL,
    trace: "off",
  },
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3178",
    url: "http://127.0.0.1:3178",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
