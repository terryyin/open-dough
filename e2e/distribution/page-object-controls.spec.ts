// The native evaluation's fixture controls launch their own Chromium and
// use the installed fixture's browser helpers and domain builders.
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "../../dashboard/test-support/support/pageTest.ts";
import { repoRoot } from "../../dashboard/test-support/support/repositoryRoot.ts";

const exec = promisify(execFile);

for (const [control, behavior] of [
  ["native", "preserves held reads and expected and actual diagnostics"],
  ["makeme", "uses fresh item setup and preserves causal observations"],
]) {
  test(`the ${control} page-object fixture ${behavior}`, async () => {
    const { stdout } =
      await test.step("When the native evaluation runs the browser control", () =>
        exec(
          process.execPath,
          [
            "--test",
            "--test-reporter=tap",
            `Distribution/evaluation/tests/page-objects/page-object-${control}-browser-proof.mjs`,
          ],
          { cwd: repoRoot },
        ));
    await test.step("Then the browser control reports one passing case", async () => {
      await test.info().attach("Browser control results", {
        body: stdout,
        contentType: "text/plain",
      });
      expect(stdout).toMatch(/^# pass 1$/m);
    });
  });
}
