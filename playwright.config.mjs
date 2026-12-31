import { defineConfig, devices } from "@playwright/test";

// Browser-Tests gegen die lokale Seite; Supabase wird durch tests/e2e/fake-db.js ersetzt.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://127.0.0.1:8813", locale: "de-DE", timezoneId: "Europe/Berlin", serviceWorkers: "block", trace: "retain-on-failure" },
  projects: [
    { name: "handy", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: { command: "python3 -m http.server 8813 --bind 127.0.0.1 --directory src", url: "http://127.0.0.1:8813/index.html", reuseExistingServer: !process.env.CI, stderr: "ignore" },
});
