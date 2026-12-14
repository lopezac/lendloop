import { loadEnvConfig } from "@next/env";
import { defineConfig } from "@playwright/test";

loadEnvConfig(process.cwd(), true);

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3000" },
  expect: { timeout: 10_000 },
});
