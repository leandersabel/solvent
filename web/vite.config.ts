import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  build: { outDir: "dist", target: "es2022", assetsInlineLimit: 0 },
  server: { proxy: { "/api": "http://localhost:8765" } },
  test: { include: ["src/**/*.test.ts"] },
});
