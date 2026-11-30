import { defineConfig } from "@playwright/test";

export default defineConfig({
  projects: [
    { name: "starter", testDir: "./src", testMatch: "**/*.e2e.ts" },
    { name: "browser-static-assets", testDir: "./.capabilities/browser-static-assets/files/src", testMatch: "browser-entry.e2e.ts" },
  ],
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8788",
    browserName: "chromium",
    headless: true,
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run e2e:server",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    url: "http://127.0.0.1:8788",
  },
});
