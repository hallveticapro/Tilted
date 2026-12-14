import { defineConfig, devices } from "@playwright/test";

function resolvePlaywrightWorkers(value?: string): number | undefined {
  if (value === undefined) return undefined;
  const workers = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(workers) || workers < 1 || workers > 16 || String(workers) !== value) {
    throw new Error("PLAYWRIGHT_WORKERS must be an integer from 1 through 16");
  }
  return workers;
}

const playwrightWorkers = resolvePlaywrightWorkers(process.env.PLAYWRIGHT_WORKERS);

export default defineConfig({
  ...(playwrightWorkers === undefined ? {} : { workers: playwrightWorkers }),
  testDir: "./tests/e2e",
  fullyParallel: false,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://127.0.0.1:4173",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run build && npm run preview -- --host 127.0.0.1",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
