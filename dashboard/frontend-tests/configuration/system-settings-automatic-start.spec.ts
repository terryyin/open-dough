// System settings → Automatic start against a machine setting the stubbed
// local endpoint keeps: no saved file answers On.
import { createElement } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { AutomaticStartSettings } from "../../src/AutomaticStartSettings.tsx";
import {
  automaticStartSaveEndpoint,
  type AutomaticStartSetting,
} from "../../src/automaticStartSetting.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";

function machineSetting() {
  let saved: AutomaticStartSetting = { enabled: true };
  const posted: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((endpoint: string, init?: { body?: string }) => {
      if (endpoint === automaticStartSaveEndpoint) {
        saved = JSON.parse(init?.body ?? "") as AutomaticStartSetting;
        posted.push(saved);
      }
      return Promise.resolve(Response.json(saved));
    }),
  );
  return posted;
}

const status = () =>
  page.getByRole("status").filter({ hasText: /^Automatic start:/ });

test("automatic start reads On by default and a turned-off setting reads Off after a reload", async () => {
  const posted = machineSetting();
  const view = await mountComponent(createElement(AutomaticStartSettings));
  await expect.element(status()).toHaveTextContent("Automatic start: On");
  await expect
    .element(page.getByText(/named next stories wait for a manual start/))
    .toBeVisible();

  await page.getByRole("button", { name: "Turn off automatic start" }).click();
  await expect.element(status()).toHaveTextContent("Automatic start: Off");
  expect(posted).toEqual([{ enabled: false }]);

  view.rerender(createElement(AutomaticStartSettings, { key: "reloaded" }));
  await expect.element(status()).toHaveTextContent("Automatic start: Off");
  await expect
    .element(page.getByRole("button", { name: "Turn on automatic start" }))
    .toBeVisible();
});
