import { defineConfig } from "vitest/config";

// Unit tests (pure logic) and function tests (handlers with mocked fetch and
// @netlify/blobs). E2E specs live in tests/e2e and run under Playwright only.
export default defineConfig({
  test: {
    environment: "node",
    include: [
      "tests/unit/**/*.test.{js,mjs,ts,mts}",
      "tests/functions/**/*.test.{js,mjs,ts,mts}",
    ],
    exclude: ["tests/e2e/**", "node_modules/**"],
    // Allowed only while the suite is empty (wave 1). Pia should turn this
    // off once tests exist so an accidentally empty run fails the build.
    passWithNoTests: true,
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
    testTimeout: 10_000,
  },
});
