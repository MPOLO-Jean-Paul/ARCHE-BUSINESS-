import { defineConfig, devices } from "@playwright/test";
import { isolatedRecette } from "./src/lib/release";

if (!isolatedRecette()) throw Error("Playwright requiert ARCHE_RECETTE=1, SITE_URL local et la base PostgreSQL fictive arche_recette.");

export default defineConfig({
  testDir: "./e2e", workers: 1, fullyParallel: false, timeout: 30000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://localhost:3000", actionTimeout: 8000, navigationTimeout: 12000, trace: "retain-on-failure", screenshot: "only-on-failure",
    launchOptions: { executablePath: process.env.ARCHE_CHROMIUM_EXECUTABLE },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm start --hostname 127.0.0.1 --port 3000",
    url: "http://localhost:3000/api/health", reuseExistingServer: false, timeout: 45000,
  },
});
