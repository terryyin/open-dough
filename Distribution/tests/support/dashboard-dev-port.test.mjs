import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { resolveConfig } from "vite";

const configFile = fileURLToPath(
  new URL("../../../dashboard/vite.config.mts", import.meta.url),
);

test("the dashboard development server uses its dedicated port", async () => {
  const config = await resolveConfig({ configFile, logLevel: "warn" }, "serve");

  assert.equal(config.server.port, 43127);
  assert.equal(config.server.strictPort, true);
});
