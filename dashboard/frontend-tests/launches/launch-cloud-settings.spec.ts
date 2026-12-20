import { createElement, useState } from "react";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { defaultSessionPolicy } from "../../src/agentLaunch.ts";
import { instructionTranscription } from "../../src/instructionTranscriptionSource.ts";
import { LaunchDialog } from "../../src/LaunchDialog.tsx";
import type { LaunchDialogProps } from "../../src/LaunchDialogProps.ts";
import type { ReadLaunchHostOptions } from "../../src/launchHostOptionsClient.ts";
import { storySession } from "../../src/LaunchSessionPolicy.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { launchDialog } from "./ad-hoc-launch-page.ts";
import { codexCatalog, optionLabels } from "./launch-host-options-page.ts";

async function mountCloudDialog(
  readOptions = vi
    .fn<ReadLaunchHostOptions>()
    .mockResolvedValue(codexCatalog()),
) {
  const source = makeMe.aPublishedSource.openDough.please();
  const start = vi.fn<LaunchDialogProps["onStart"]>().mockResolvedValue(true);
  function StoryLaunch() {
    const [selected, select] = useState(false);
    return createElement(LaunchDialog, {
      readOptions,
      transcription: instructionTranscription,
      sourceId: source.id,
      cloud: { selected, select },
      host: "codex",
      heading: "Start refinement",
      description: "Refine the story.",
      fieldLabel: "Instruction",
      session: storySession({
        policy: defaultSessionPolicy,
        onPolicy: vi.fn(),
        offer: "unavailable",
        kept: false,
        workflowName: "refinement",
      }),
      onStart: start,
      onClose: vi.fn(),
    });
  }
  await mountComponent(createElement(StoryLaunch));
  const form = launchDialog();
  const cloud = form.dialog.getByRole("checkbox", {
    name: "Run in Codex Cloud",
  });
  return { form, cloud, start, readOptions };
}

test.each([
  { model: "native-sol", effort: "ultra" },
  { model: "native-luna" },
  { effort: "ultra" },
  {},
])(
  "Cloud forwards only the chosen overrides ($model, $effort)",
  async (choice) => {
    const { form, cloud, start } = await mountCloudDialog();
    await cloud.click();
    expect(optionLabels(form.model)[0]).toBe("Use Cloud default");
    expect(optionLabels(form.effort)[0]).toBe("Use Cloud default");
    await form.model.selectOptions(choice.model ?? "");
    await form.effort.selectOptions(choice.effort ?? "");
    await form.start.click();
    await expect.element(form.dialog).not.toBeInTheDocument();
    expect(start).toHaveBeenCalledExactlyOnceWith({
      host: "codex",
      location: "cloud",
      instruction: "",
      ...choice,
    });
  },
);

test("Cloud and local settings survive toggling with one local catalog", async () => {
  const { form, cloud, readOptions, start } = await mountCloudDialog();
  await form.model.selectOptions("native-sol");
  await form.effort.selectOptions("ultra");
  await cloud.click();
  await expect.element(form.model).toHaveValue("");
  await expect.element(form.effort).toHaveValue("");
  await form.model.selectOptions("native-luna");
  await form.effort.selectOptions("low");
  await cloud.click();
  await expect.element(form.model).toHaveValue("native-sol");
  await expect.element(form.effort).toHaveValue("ultra");
  await cloud.click();
  await expect.element(form.model).toHaveValue("native-luna");
  await expect.element(form.effort).toHaveValue("low");
  expect(readOptions).toHaveBeenCalledTimes(1);
  await cloud.click();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(start).toHaveBeenCalledExactlyOnceWith({
    host: "codex",
    instruction: "",
    model: "native-sol",
    effort: "ultra",
  });
});

test("Cloud defaults remain usable after local discovery fails", async () => {
  const { form, cloud, start } = await mountCloudDialog(
    vi.fn<ReadLaunchHostOptions>().mockRejectedValue(new Error("Unavailable")),
  );
  await cloud.click();
  await expect
    .element(form.dialog.getByText(/local Codex choices could not be read/i))
    .toBeVisible();
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();
  expect(start).toHaveBeenCalledExactlyOnceWith({
    host: "codex",
    location: "cloud",
    instruction: "",
  });
});

test("Cloud explains incompatible effort after a model change and waits for a new choice", async () => {
  const { form, cloud, start } = await mountCloudDialog();
  await cloud.click();
  await form.model.selectOptions("native-sol");
  await form.effort.selectOptions("ultra");
  await form.model.selectOptions("native-luna");
  await expect.element(form.effort).toHaveValue("ultra");
  await expect
    .element(form.effort)
    .toHaveAccessibleDescription(
      /choose a supported effort or use the Cloud default/i,
    );
  await expect.element(form.start).toBeDisabled();
  expect(start).not.toHaveBeenCalled();
  await form.effort.selectOptions("");
  await expect.element(form.start).toBeEnabled();
});
