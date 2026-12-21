import { defineConfig } from "vitest/config";
import { backendGroup } from "./test-support/support/browserTestGroups.mjs";
import { groupSpecFiles } from "./test-support/support/testFiles.mjs";
import { useDisposableTestMachine } from "./test-support/support/disposableTestMachine.mjs";

useDisposableTestMachine();

// Dashboard Backend Test: every backend spec, on Vitest in Node
// (../scripts/test-backend.mjs).
export default defineConfig({
  test: {
    include: groupSpecFiles(import.meta.dirname, [backendGroup.root]).map(
      (file) => `dashboard/${file}`,
    ),
    includeTaskLocation: true,
    environment: "node",
    globalSetup: [
      `${import.meta.dirname}/test-support/support/backendGlobalSetup.ts`,
    ],
  },
});
