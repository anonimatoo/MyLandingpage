import { defineConfig, devices } from "@playwright/test";
const executablePath = process.env.CHROMIUM_PATH;
export default defineConfig({
  testDir: "tests",
  timeout: 35000,
  workers: 2,
  use: {
    ...devices["Desktop Chrome"],
    launchOptions: { executablePath, args: ["--no-sandbox"] },
  },
  projects: [
    {
      name: "publico",
      testMatch: "public.spec.ts",
      use: { baseURL: "http://localhost:3100" },
    },
    {
      name: "persistencia-painel",
      testMatch: "production.spec.ts",
      use: { baseURL: "http://localhost:3101" },
    },
  ],
  webServer: [
    {
      command: "npm run start -- --hostname 127.0.0.1 --port 3100",
      url: "http://localhost:3100",
      reuseExistingServer: !process.env.CI,
      timeout: 30000,
    },
    {
      command: "node tests/fixtures/start-production.mjs",
      url: "http://localhost:3101",
      reuseExistingServer: false,
      timeout: 40000,
    },
  ],
});
