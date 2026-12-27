import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "scripts/migrate.ts", "scripts/seed.ts"],
  format: ["esm"],
  target: "node22",
  platform: "node",
  outDir: "dist",
  clean: true,
  sourcemap: true,
  // The contract is TypeScript source in the workspace, so bundle it in.
  noExternal: ["@create/contract"],
});
