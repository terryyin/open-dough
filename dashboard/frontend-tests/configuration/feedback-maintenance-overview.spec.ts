import { createElement } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { FeedbackMaintenanceSettings } from "../../src/FeedbackMaintenanceSettings.tsx";
import {
  feedbackMaintenanceEndpoint,
  feedbackMaintenanceRemoveEndpoint,
  feedbackMaintenanceSaveEndpoint,
} from "../../src/feedbackMaintenanceSetting.ts";
import type { FeedbackMaintenanceState } from "../../src/feedbackMaintenanceState.ts";
import { ProjectsOnPage } from "../../src/projectList.tsx";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";

test("feedback maintenance shows the page observation and requests a reread after saving and removing the setting", async () => {
  const project = makeMe.aPublishedSource.openDough.please();
  const due = "2026-11-23";
  const feedbackMaintenance: FeedbackMaintenanceState = {
    source: project.id,
    nextDue: { date: due, reached: true },
    lastLaunch: { kind: "running", due },
  };
  const endpoints: string[] = [];
  const requests = vi
    .spyOn(globalThis, "fetch")
    .mockImplementation((endpoint) => {
      if (typeof endpoint !== "string")
        throw new Error("Expected a setting URL");
      endpoints.push(endpoint);
      if (endpoint === feedbackMaintenanceSaveEndpoint) {
        return Promise.resolve(
          Response.json({ enabled: true, choice: { host: "claude" } }),
        );
      }
      if (
        endpoint === feedbackMaintenanceEndpoint ||
        endpoint === feedbackMaintenanceRemoveEndpoint
      ) {
        return Promise.resolve(Response.json({ enabled: false }));
      }
      throw new Error(`Unexpected request ${endpoint}`);
    });
  onTestFinished(() => {
    requests.mockRestore();
  });
  const rereadSessions = vi.fn();
  const settings = (observation: FeedbackMaintenanceState) =>
    createElement(ProjectsOnPage, {
      projects: [project],
      replaceProjects: vi.fn(),
      children: createElement(FeedbackMaintenanceSettings, {
        feedbackMaintenance: observation,
        rereadSessions,
      }),
    });
  const view = await mountComponent(settings(feedbackMaintenance));
  const setting = page
    .getByRole("status")
    .filter({ hasText: /^Feedback maintenance:/ });
  const maintenance = page
    .getByRole("status")
    .filter({ hasText: "Last automatic launch" });
  await expect.element(setting).toHaveTextContent("Feedback maintenance: Off");
  await expect
    .element(maintenance)
    .toHaveTextContent(
      `Due since ${due}. Last automatic launch: running (due ${due}).`,
    );
  expect(rereadSessions).not.toHaveBeenCalled();

  await page.getByRole("button", { name: "Turn on", exact: true }).click();
  await expect
    .element(setting)
    .toHaveTextContent(
      "Feedback maintenance: On, Claude Code, default model (your Claude Code setting), medium effort",
    );
  expect(rereadSessions).toHaveBeenCalledTimes(1);
  view.rerender(
    settings({ ...feedbackMaintenance, lastLaunch: { kind: "done", due } }),
  );
  await expect
    .element(maintenance)
    .toHaveTextContent(
      `Due since ${due}. Last automatic launch: done (due ${due}).`,
    );

  await page.getByRole("button", { name: "Turn off", exact: true }).click();
  await expect.element(setting).toHaveTextContent("Feedback maintenance: Off");
  expect(rereadSessions).toHaveBeenCalledTimes(2);
  expect(endpoints).toEqual([
    feedbackMaintenanceEndpoint,
    feedbackMaintenanceSaveEndpoint,
    feedbackMaintenanceRemoveEndpoint,
  ]);
});
