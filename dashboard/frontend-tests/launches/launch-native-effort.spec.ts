import { createElement } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { requestedSettings } from "../../src/launchChoices.ts";
import type { LaunchAttemptSource } from "../../src/launchAttempts.ts";
import { StartSession } from "../../src/StartSession.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import type { ReadLaunchHostOptions } from "../../src/launchHostOptionsClient.ts";
import { launchSettingsBlocked } from "../../src/useLaunchSettings.ts";
import {
  codexCatalog,
  mountCatalogDialog,
  optionLabels,
} from "./launch-host-options-page.ts";
import {
  adHocLaunches,
  launchDialog,
  startSession,
} from "./ad-hoc-launch-page.ts";
import { useMountedLaunchAttempts } from "./mounted-launch-attempts.ts";
import { zoomToTwoHundredPercent } from "./launch-layout-page.ts";

test("Codex model changes preserve compatible effort and keep incompatible effort invalid with linked feedback", async () => {
  const read = vi.fn<ReadLaunchHostOptions>().mockResolvedValue(codexCatalog());
  const { form } = await mountCatalogDialog({
    readOptions: read,
    initialHost: "codex",
  });
  await form.model.selectOptions("native-sol");
  await expect
    .poll(() => optionLabels(form.effort))
    .toEqual(["Use Codex setting", "low — Quick", "ultra — Deep"]);
  await form.effort.selectOptions("ultra");
  await form.model.selectOptions("native-luna");
  await expect.element(form.effort).toHaveValue("ultra");
  await expect.element(form.effort).toHaveAttribute("aria-invalid", "true");
  await expect
    .element(form.effort)
    .toHaveAccessibleDescription(/cannot be verified/);
  await expect.element(form.start).toBeDisabled();

  await form.effort.selectOptions("low");
  await form.model.selectOptions("native-sol");
  await expect.element(form.effort).toHaveValue("low");
  await expect.element(form.start).toBeEnabled();
  await form.effort.selectOptions("");
  await expect.element(form.effort).not.toHaveAttribute("aria-invalid", "true");
  await expect.element(form.start).toBeEnabled();
});

test("an unknown configured Codex model leaves defaults usable and Start visible at narrow and zoomed widths", async () => {
  const read = vi
    .fn<ReadLaunchHostOptions>()
    .mockResolvedValue(codexCatalog("custom-model"));
  const { form } = await mountCatalogDialog({
    readOptions: read,
    initialHost: "codex",
    viewport: { width: 390, height: 600 },
  });
  await expect.poll(() => optionLabels(form.effort)).toHaveLength(3);
  await expect
    .element(
      form.dialog.getByText(
        /Codex resolves its configured reasoning effort in the launch workspace/,
      ),
    )
    .toBeVisible();
  await expect.element(form.start).toBeEnabled();
  await expect.element(form.start).toBeInViewport();
  await form.effort.selectOptions("ultra");
  await expect
    .element(
      form.dialog.getByText(/will be verified there before initial input/),
    )
    .toBeVisible();
  await zoomToTwoHundredPercent();
  await expect.element(form.start).toBeInViewport();
  await form.effort.selectOptions("");
  await expect.element(form.start).toBeEnabled();
  await userEvent.keyboard("{Escape}");
});

test("Codex submits the explicit effort and instruction without overriding the offered configured model", async () => {
  const read = vi
    .fn<ReadLaunchHostOptions>()
    .mockResolvedValue(codexCatalog("native-sol"));
  const { form, start } = await mountCatalogDialog({
    readOptions: read,
    initialHost: "codex",
  });
  await expect
    .poll(() => optionLabels(form.effort))
    .toEqual(["Use Codex setting", "low — Quick", "ultra — Deep"]);
  await expect.element(form.model).toHaveValue("");
  await form.effort.selectOptions("ultra");
  await form.instruction.fill("Explain the build");
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();

  expect(start).toHaveBeenCalledExactlyOnceWith({
    host: "codex",
    instruction: "Explain the build",
    effort: "ultra",
  });
  const choices = start.mock.calls[0]?.[0];
  if (choices === undefined) throw new Error("Missing submitted choices");
  expect(choices).not.toHaveProperty("model");
  const settings = requestedSettings(choices);
  expect(settings).toEqual({
    host: "codex",
    instruction: "Explain the build",
    effort: "ultra",
  });
  expect(settings).not.toHaveProperty("model");
});

test("an effort-only Codex ad hoc Start sends the typed request without a model override", async () => {
  const project = makeMe.aPublishedSource.openDough.please();
  const accepted = makeMe.anAcceptedAttempt
    .requesting({
      source: project.id,
      workflow: "ad-hoc",
      host: "codex",
      instruction: "Explain the build",
      effort: "ultra",
    })
    .please();
  const running = makeMe.anAttemptObservation
    .of(accepted)
    .owned(true)
    .running(true)
    .please();
  const source = {
    accept: vi.fn<LaunchAttemptSource["accept"]>().mockResolvedValue({
      kind: "accepted",
      attempt: running,
    }),
    waitForChange: vi
      .fn<LaunchAttemptSource["waitForChange"]>()
      .mockResolvedValue(undefined),
  };
  vi.stubGlobal(
    "fetch",
    vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json(codexCatalog("native-sol"))),
  );
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  const machine = makeMe.aMachineAnswer.please();
  const offers = adHocLaunches();
  function Launcher() {
    const attempts = useMountedLaunchAttempts(machine, source, 0);
    return createElement(StartSession, {
      project: project.label,
      sourceId: project.id,
      launches: { ...offers, ...attempts },
      presentTerminal: vi.fn(),
    });
  }
  await mountComponent(createElement(Launcher));
  await startSession(project.label).click();
  const form = launchDialog();
  await form.host.selectOptions("codex");
  await expect
    .poll(() => optionLabels(form.effort))
    .toEqual(["Use Codex setting", "low — Quick", "ultra — Deep"]);
  await expect.element(form.model).toHaveValue("");
  await form.effort.selectOptions("ultra");
  await form.instruction.fill("Explain the build");
  await form.start.click();
  await expect.element(form.dialog).not.toBeInTheDocument();

  expect(source.accept).toHaveBeenCalledExactlyOnceWith(
    {
      source: project.id,
      workflow: "ad-hoc",
      host: "codex",
      instruction: "Explain the build",
      effort: "ultra",
    },
    false,
  );
  expect(source.accept.mock.calls[0]?.[0]).not.toHaveProperty("model");
});

test("Cursor refuses an effort the chosen model does not list until a listed effort is chosen", () => {
  const catalog = makeMe.aLaunchHostOptions
    .with({
      models: [
        {
          model: "fixture-orb",
          name: "Fixture Orb",
          description: "",
          efforts: [{ effort: "high", description: "" }],
        },
        {
          model: "fixture-luna",
          name: "Fixture Luna",
          description: "",
          efforts: [{ effort: "medium", description: "" }],
        },
      ],
    })
    .please();
  expect(launchSettingsBlocked("cursor", "fixture-orb", "high", catalog)).toBe(
    false,
  );
  expect(launchSettingsBlocked("cursor", "fixture-luna", "high", catalog)).toBe(
    true,
  );
  expect(
    launchSettingsBlocked("cursor", "fixture-luna", "medium", catalog),
  ).toBe(false);
});
