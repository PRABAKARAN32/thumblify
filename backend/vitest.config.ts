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
    lines: 65,
    statements: 65,
    branches: 45,
    functions: 70
      },
    },
  silent: true
  },
});