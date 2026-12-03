import { createElement } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { DashboardBackupSettings } from "../../src/DashboardBackupSettings.tsx";
import type { DashboardBackupSetting } from "../../src/dashboardBackupSetting.ts";
import type { DashboardBackupSource } from "../../src/dashboardBackupSource.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { activateButton } from "../page-objects/activateButton.ts";

test("saves a destination, shows a running backup and keeps its verified details after a failed retry", async () => {
  const destination = "/Volumes/Private Backup";
  const path = `${destination}/dashboard-backup-2026-11-14`;
  const capturedAt = "2026-11-14T13:00:00.000Z";
  const contents = ["projects-production.json", "launch-history/usage.json"];
  const latestBackup = { path, contents, capturedAt, verified: true as const };
  const configured = makeMe.aDashboardBackupSetting
    .with({ destination })
    .please();
  const verified = makeMe.aDashboardBackupSetting
    .with({
      destination,
      latest: latestBackup,
    })
    .please();
  const problem = "Backup failed. The destination is unavailable.";
  let finish!: (answer: DashboardBackupSetting) => void;
  const pending = new Promise<DashboardBackupSetting>((resolve) => {
    finish = resolve;
  });
  const source: DashboardBackupSource = {
    read: () =>
      Promise.resolve(
        makeMe.aDashboardBackupSetting.with({ destination: null }).please(),
      ),
    save: vi.fn<DashboardBackupSource["save"]>().mockResolvedValue(configured),
    backUpNow: vi
      .fn<DashboardBackupSource["backUpNow"]>()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce(
        makeMe.aDashboardBackupSetting
          .with({ destination, latest: latestBackup, problem })
          .please(),
      ),
  };
  await mountComponent(createElement(DashboardBackupSettings, { source }));
  const field = page.getByRole("textbox", { name: "Backup destination" });
  const backup = page.getByRole("button", { name: "Back up now" });
  await expect.element(backup).toBeDisabled();
  await userEvent.fill(field, destination);
  await activateButton(page.getByRole("button", { name: "Save destination" }));
  await expect.element(backup).toBeEnabled();
  expect(source.save).toHaveBeenCalledWith(destination);
  await expect.element(field).toHaveValue(destination);
  await userEvent.fill(field, "/Volumes/Unsaved Backup");
  await expect.element(backup).toBeDisabled();
  await userEvent.fill(field, destination);

  await activateButton(backup);
  await expect
    .element(
      page
        .getByRole("status")
        .filter({ hasText: "Backing up dashboard data…" }),
    )
    .toBeVisible();
  await expect.element(backup).toBeDisabled();
  finish(verified);
  const latest = page.getByRole("region", { name: "Latest verified backup" });
  await expect.element(latest.getByText(path)).toBeVisible();
  const time = latest.getByText(new Date(capturedAt).toLocaleString());
  await expect.element(time).toHaveAttribute("datetime", capturedAt);
  for (const file of contents)
    await expect.element(latest.getByText(file)).toBeVisible();

  await activateButton(backup);
  await expect.element(page.getByRole("alert")).toHaveTextContent(problem);
  await expect.element(latest.getByText(path)).toBeVisible();
  await expect.element(backup).toBeEnabled();
});

test("open settings refresh the latest scheduled failure and recovery", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  onTestFinished(() => {
    vi.useRealTimers();
  });
  const destination = "/Volumes/Private Backup";
  const prior = `${destination}/dashboard-backup-2026-12-01`;
  const successor = `${destination}/dashboard-backup-2026-12-02`;
  const problem = "Backup failed. The destination is unavailable.";
  const latest = {
    path: prior,
    capturedAt: "2026-12-01T13:00:00.000Z",
    contents: ["projects-production.json"],
    verified: true as const,
  };
  const configured = makeMe.aDashboardBackupSetting
    .with({ destination, latest })
    .please();
  const source: DashboardBackupSource = {
    read: vi
      .fn<DashboardBackupSource["read"]>()
      .mockResolvedValueOnce(configured)
      .mockResolvedValueOnce(
        makeMe.aDashboardBackupSetting
          .with({ destination, latest, problem })
          .please(),
      )
      .mockResolvedValue(
        makeMe.aDashboardBackupSetting
          .with({
            destination,
            latest: {
              ...latest,
              path: successor,
              capturedAt: "2026-12-02T13:00:00.000Z",
            },
          })
          .please(),
      ),
    save: vi.fn<DashboardBackupSource["save"]>(),
    backUpNow: vi.fn<DashboardBackupSource["backUpNow"]>(),
  };
  await mountComponent(createElement(DashboardBackupSettings, { source }));
  const region = page.getByRole("region", { name: "Latest verified backup" });
  await expect.element(region.getByText(prior)).toBeVisible();

  await vi.advanceTimersToNextTimerAsync();
  await expect.element(page.getByRole("alert")).toHaveTextContent(problem);
  await expect.element(region.getByText(prior)).toBeVisible();

  await vi.advanceTimersToNextTimerAsync();
  await expect.element(region.getByText(successor)).toBeVisible();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  expect(source.backUpNow).not.toHaveBeenCalled();
});
