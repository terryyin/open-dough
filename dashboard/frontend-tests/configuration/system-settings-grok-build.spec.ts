import { createElement } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { GrokBuildSettings } from "../../src/GrokBuildSettings.tsx";
import type { GrokBuildConfigurationSource } from "../../src/grokBuildConfigurationSource.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import "../../src/project-configuration.css";
import "../../src/api-key-settings.css";

const key = "grok-synthetic-held-status-084";

test("Grok Build settings show whether a key is saved and send a new key without echoing it", async () => {
  const save = vi
    .fn<GrokBuildConfigurationSource["save"]>()
    .mockResolvedValue(
      makeMe.aGrokBuildConfigurationStatus.with({ configured: true }).please(),
    );
  const source: GrokBuildConfigurationSource = {
    read: () =>
      Promise.resolve(
        makeMe.aGrokBuildConfigurationStatus
          .with({ configured: false })
          .please(),
      ),
    save,
    remove: vi.fn(),
  };
  await mountComponent(
    createElement(
      "main",
      { className: "system-settings" },
      createElement(GrokBuildSettings, { source }),
    ),
  );
  const section = page.getByRole("region", { name: "Grok Build", exact: true });
  await expect
    .element(section.getByRole("status").filter({ hasText: "Grok Build key:" }))
    .toHaveTextContent("Grok Build key: Not configured");

  await userEvent.fill(section.getByLabelText("Grok Build API key"), key);
  await userEvent.click(
    section.getByRole("button", { name: "Save Grok Build key", exact: true }),
  );
  await expect
    .element(section.getByRole("status").filter({ hasText: "Grok Build key:" }))
    .toHaveTextContent("Grok Build key: Configured");
  expect(save).toHaveBeenCalledWith(key);
  expect(document.body.textContent).not.toContain(key);
  await expect
    .element(section.getByLabelText("Grok Build API key"))
    .toHaveValue("");
});
