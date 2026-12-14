import { defineConfig, devices } from "@playwright/test";

// PORT lets parallel worktrees run e2e side by side.
const port = Number(process.env.PORT ?? 4321);
const baseURL = `http://localhost:${port}/2p2c/`;

/** Smoke tests against the production build served with the `/2p2c` base path. Run `pnpm build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  webServer: {
    command: `pnpm preview --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 812 },
      },
    },
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
});
