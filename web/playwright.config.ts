import { defineConfig } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const DB = join(tmpdir(), "solvent-scenarios", "solvent.db");
export const PORT = 8765;

export default defineConfig({
  testDir: "../tests/scenarios",
  fullyParallel: false,
  workers: 1,
  use: { baseURL: `http://localhost:${PORT}` },
  webServer: {
    command:
      "rm -rf $(dirname $SOLVENT_DB) && mkdir -p $(dirname $SOLVENT_DB) && uv run --project ../server solvent serve",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    env: {
      SOLVENT_DB: DB,
      SOLVENT_SECRET:
        "scenario-test-secret-padded-to-be-long-enough-for-the-minimum",
      SOLVENT_PORT: String(PORT),
      SOLVENT_BASE_URL: `http://localhost:${PORT}`,
      SOLVENT_STATIC: "dist",
      TRUSTED_PROXY_HOPS: "1",
      TRUSTED_PROXY_ADDRESSES: "127.0.0.1,::1",
    },
  },
});
