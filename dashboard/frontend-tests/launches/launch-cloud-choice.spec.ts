import { createElement } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import type { LaunchChoices, LaunchWorkflow } from "../../src/agentLaunch.ts";
import { StartLaunch } from "../../src/StartLaunch.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";

// A queued story whose plan allows cloud execution, with its Start open.
async function openStart(workflow: LaunchWorkflow) {
  const start = vi
    .fn<(choices: LaunchChoices) => Promise<boolean>>()
    .mockResolvedValue(true);
  await mountComponent(
    createElement(StartLaunch, {
      work: {
        ...makeMe.aWorkEntry
          .with({ identity: "SEED-7#cloud", title: "Run this in the cloud" })
          .please(),
        cloudExecution: true,
      },
      sourceId: makeMe.aPublishedSource.pygardon.please().id,
      target: "main",
      workflow,
      establishesStart: true,
      note: undefined,
      attempt: undefined,
      options: undefined,
      onStart: start,
    }),
  );
  await page.getByRole("button", { name: `Start ${workflow}` }).click();
  const form = launchDialog();
  return {
    form,
    start,
    cloud: (name: RegExp) => form.dialog.getByRole("checkbox", { name }),
  };
}

test("Claude Code cloud is offered at Claude's default effort, which stays behind", async () => {
  const { form, start, cloud } = await openStart("refinement");
  await expect.element(form.effort).toHaveValue("medium");

  await cloud(/^Run in Claude Code cloud/).click();
  await form.start.click();

  await expect.element(form.dialog).not.toBeInTheDocument();
  const [choices] = start.mock.calls[0] ?? [];
  expect(choices).toMatchObject({ host: "claude", location: "cloud" });
  expect(choices).not.toHaveProperty("effort");
  expect(choices).not.toHaveProperty("model");
});

test("a chosen effort keeps Claude Code cloud from being chosen", async () => {
  const { form, cloud } = await openStart("refinement");

  await form.effort.selectOptions("high");

  await expect.element(cloud(/^Run in Claude Code cloud/)).toBeDisabled();
});

test("execution is offered in Claude Code cloud and Codex Cloud only", async () => {
  const { form, cloud } = await openStart("execution");
  await expect.element(cloud(/^Run in Claude Code cloud/)).toBeEnabled();

  await form.host.selectOptions("codex");
  await expect.element(cloud(/^Run in Codex Cloud/)).toBeEnabled();

  await form.host.selectOptions("cursor");
  await expect.poll(() => cloud(/^Run in/).elements()).toEqual([]);
});

test.each([
  [
    "execution",
    "claude",
    /After the project’s normal checks pass, it merges that branch into main automatically\. This dashboard then deletes the merged branch from origin\./,
  ],
  [
    "execution",
    "codex",
    /After the project’s normal checks pass, it merges that branch into main automatically and deletes it\./,
  ],
  [
    "refinement",
    "claude",
    /Start authorizes Claude Code cloud to prepare the story on a preparation branch that stays in its hosted checkout, and to publish Preparing, the finished refinement and its session record to main on origin\./,
  ],
  [
    "refinement",
    "codex",
    /Start authorizes Codex Cloud to prepare the story on a preparation branch that stays in its hosted checkout, and to publish Preparing, the finished refinement and its session record to main on origin\./,
  ],
] as const)(
  "before a cloud %s, Start says what %s does with its branch and main",
  async (workflow, host, words) => {
    const { form, cloud } = await openStart(workflow);
    await form.host.selectOptions(host);

    await cloud(/^Run in/).click();

    await expect.element(form.start).toHaveAccessibleDescription(words);
  },
);
