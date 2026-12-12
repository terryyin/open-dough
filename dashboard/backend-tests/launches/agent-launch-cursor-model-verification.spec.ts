import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { listedCursorModels } from "../../server/hosts/cursor/options.ts";
import { projectCursorModels } from "../../server/hosts/cursor/modelIds.ts";
import { cursorHost } from "../../server/cursorHost.ts";
import { admitLaunchSettings } from "../../server/launchSettingsAdmission.ts";
import { installFakeCursor } from "../../test-support/support/fakeCursor.ts";

const request = makeMe.aLaunchRequest
  .adHoc({ host: "cursor" })
  .requestingModel("gpt-5.2")
  .withInstruction("Do work")
  .please();

test.each([
  {
    name: "Cursor exits unsuccessfully",
    models: undefined,
    stderr: "Private diagnostic from Cursor.",
    explanation:
      "Grok Build CLI exited with code 1 while listing models. Run cursor-agent models for details, then retry, or use your Grok Build setting.",
  },
  {
    name: "Cursor returns no recognizable models",
    models: [],
    stderr: undefined,
    explanation:
      "Grok Build CLI returned no recognizable models. Retry, or use your Grok Build setting.",
  },
])(
  "model verification explains when $name",
  async ({ models, stderr, explanation }) => {
    const cursor = installFakeCursor();
    onTestFinished(() => {
      vi.unstubAllEnvs();
      cursor.cleanup();
    });
    for (const [key, value] of Object.entries(cursor.env))
      vi.stubEnv(key, value);
    vi.stubEnv(
      "PATH",
      [cursor.binDir, process.env["PATH"]].join(path.delimiter),
    );
    cursor.listModels(models, stderr);

    await expect(
      admitLaunchSettings(request, cursorHost),
    ).rejects.toMatchObject({
      status: 503,
      message: `Grok Build model choices could not be verified. ${explanation}`,
    });
    expect(cursor.calls()).toEqual([]);
  },
);

test("a signed-out listing and a signed-in bullet listing are offered models", () => {
  const signedOut = ["Available models", "* default (default)", ""].join("\n");
  const signedIn = [
    "You are logged in with cursor.com.",
    "Default model: grok-4.7",
    "Available models:",
    "  - default",
    "  * grok-4.7 (default)",
    "  - grok-4.6",
    "  - auto (Auto)",
    "  - gpt-5.2 (GPT-5.2​)",
    "Tip: a fixture line - not a model",
    "",
  ].join("\n");

  expect(projectCursorModels(listedCursorModels(signedOut))).toEqual([
    { model: "default", name: "default", description: "", efforts: [] },
  ]);
  expect(listedCursorModels(signedIn)).toEqual([
    { model: "default", name: "default" },
    { model: "grok-4.7", name: "grok-4.7" },
    { model: "grok-4.6", name: "grok-4.6" },
    { model: "auto", name: "Auto" },
    { model: "gpt-5.2", name: "GPT-5.2" },
  ]);
});
