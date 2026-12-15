import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.TILTED_E2E_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Expected a valid TILTED_E2E_PORT.");
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run build && npm run preview -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    ...(process.env.TILTED_CROSS_BROWSER === "1" ? [
      { name: "webkit", use: { ...devices["Desktop Safari"] } },
      { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    ] : []),
  ],
});
