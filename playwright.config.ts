import { devices } from "@playwright/test";

import type { PlaywrightTestConfig } from "@playwright/test";

const config: PlaywrightTestConfig = {
  testDir: "./tests",
  testIgnore: "**/routes/**",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command:
      "pnpm exec qwik build preview && pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort",
    env: { PHOTO_FRAME_STYLE_TEST: "1" },
    url: "http://127.0.0.1:4173",
    timeout: 120_000,
  },
};

export default config;
