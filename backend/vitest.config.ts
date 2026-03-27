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
        branches: 70,
        functions: 70,
        lines: 70,
        statements: 70,
      },
    },
  silent: true
  },
});