import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",

    coverage: {
      provider: "v8",
      reporter: ["text", "html"],

      include: [
        "controllers/**/*.ts",
        "services/**/*.ts",
        "middlewares/**/*.ts",
      ],

      thresholds: {
    lines: 60,
    statements: 60,
    branches: 40,
    functions: 60,
      },
    },
  silent: true
  },
});