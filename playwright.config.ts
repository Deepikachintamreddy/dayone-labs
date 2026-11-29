import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:3005";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 2,
  timeout: 45_000,
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    ...(process.platform === "win32" && !process.env.CI
      ? { channel: "chrome" }
      : {}),
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  ...(process.env.BASE_URL
    ? {}
    : {
        webServer: {
          command: "npm run start -- -p 3005",
          url: "http://127.0.0.1:3005",
          reuseExistingServer: false,
          timeout: 60_000,
        },
      }),
});
