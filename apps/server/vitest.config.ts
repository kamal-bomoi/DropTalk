/** biome-ignore-all lint/style/noDefaultExport: Vitest config requires a default export */
/** biome-ignore-all lint/style/useNamingConvention: NODE_ENV is an environment variable */
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.{test,spec}.ts"],
    env: {
      NODE_ENV: "development"
    }
  }
});
