import { existsSync } from "node:fs";
import { defineConfig, devices, chromium, webkit } from "@playwright/test";

// E2E: serves public/ with scripts/static-server.mjs. Every /api/* call must
// be stubbed with page.route() in the spec; the static server answers 501.
// Browsers are preinstalled (PLAYWRIGHT_BROWSERS_PATH). Never run
// `playwright install` here.

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// iPhone 15 runs on WebKit. Only add the project when a WebKit build is
// installed (story C2: "only if it launches"); otherwise it is skipped with
// a notice rather than failing every run.
const webkitInstalled = existsSync(webkit.executablePath());
if (!webkitInstalled) {
  console.warn("[playwright] WebKit not installed: skipping the 'iPhone 15' project.");
}
// Fallback only if the bundled Chromium revision is missing (version skew).
const chromiumLaunch = existsSync(chromium.executablePath())
  ? {}
  : { executablePath: "/opt/pw-browsers/chromium" };

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.{js,mjs,ts}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    trace: "off",
    serviceWorkers: "allow",
  },
  projects: [
    {
      name: "Pixel 7",
      use: { ...devices["Pixel 7"], launchOptions: chromiumLaunch },
    },
    ...(webkitInstalled ? [{ name: "iPhone 15", use: { ...devices["iPhone 15"] } }] : []),
  ],
  webServer: {
    command: `node scripts/static-server.mjs --port ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
});
