import { expect, onTestFinished, test, vi } from "vitest";
import { checkIntervalMs } from "../../src/revisionCheckSchedule.ts";
import { emulateMedia } from "../review/browser-session.ts";
import { mountBoardFrame } from "./board-frame-mount.ts";
import { banner, sessions } from "./dashboard-header-reading.ts";
import { expectServedBrandAsset } from "./frame-brand-asset.ts";
import {
  holdRevisionChecks,
  occupyRevisionStreamSlots,
} from "./revision-check-delivery.ts";
import {
  openDough,
  projectViewport,
  readsProjectBoard,
} from "./project-navigation-frame.ts";

const knead = "/opendough-knead.svg";

function observeAnimationLoads() {
  const loads: string[] = [];
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      const url = new URL(entry.name);
      if (
        url.pathname === knead &&
        (entry as PerformanceResourceTiming).initiatorType === "img"
      )
        loads.push(url.href);
    }
  });
  observer.observe({ type: "resource" });
  onTestFinished(() => {
    observer.disconnect();
  });
  return loads;
}

test("the logo kneads once when the waiting dashboard receives updates", async () => {
  await emulateMedia([
    { name: "prefers-reduced-motion", value: "no-preference" },
  ]);
  await occupyRevisionStreamSlots();
  vi.useFakeTimers({
    toFake: ["setTimeout", "clearTimeout"],
    shouldAdvanceTime: true,
  });
  const scheduledTimers = vi.spyOn(window, "setTimeout");
  const visibility = vi
    .spyOn(document, "visibilityState", "get")
    .mockReturnValue("visible");
  onTestFinished(() => {
    scheduledTimers.mockRestore();
    vi.useRealTimers();
    visibility.mockRestore();
  });
  const loads = observeAnimationLoads();
  const mark = () =>
    sessions.element().querySelector<HTMLImageElement>("img.product-mark");
  const shownAsset = () => mark()?.getAttribute("src");
  async function expectPlaybackToFinish(playbackCount: number) {
    // Resource timing and image dimensions can arrive before React handles load.
    await expect
      .poll(() =>
        scheduledTimers.mock.calls.filter(([, delay]) => delay === 3_780),
      )
      .toHaveLength(playbackCount);
    await vi.advanceTimersByTimeAsync(4_000);
    await expect.poll(shownAsset).toBe("/icon-64.png");
  }
  const connection = banner.getByRole("img", {
    name: /^Dashboard connection:/,
  });
  const checks = holdRevisionChecks({ changed: false, heads: new Map() });
  const frame = await mountBoardFrame(
    openDough,
    projectViewport,
    "stories",
    {},
    { revisionCheck: checks.revisionCheck },
  );
  await readsProjectBoard(openDough);
  await expect
    .poll(() => document.querySelector(".board [aria-busy='true']"))
    .toBeNull();
  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => checks.asked()).toBe(1);
  expect(frame.subscriptionCount()).toBe(0);
  await expect
    .element(connection)
    .toHaveAccessibleName(
      "Dashboard connection: awaiting updates since return",
    );
  await expect.poll(shownAsset).toBe("/icon-64.png");
  expect(loads).toEqual([]);

  checks.answer(0);
  await expect
    .element(connection)
    .toHaveAccessibleName(
      "Dashboard connection: updates received since return",
    );
  await expect.poll(shownAsset).toMatch(/^\/opendough-knead\.svg\?play=/);
  const first = mark();
  if (first === null) throw new Error("Expected a playing product mark.");
  await expect.poll(() => first.naturalWidth).toBe(256);
  const firstURL = first.currentSrc;
  await expect.poll(() => loads).toEqual([firstURL]);
  await expectServedBrandAsset(firstURL, "kneadingAnimation");
  await expectPlaybackToFinish(1);

  await vi.advanceTimersByTimeAsync(checkIntervalMs);
  await expect.poll(() => checks.asked()).toBe(2);
  checks.answer(1);
  await vi.advanceTimersByTimeAsync(4_000);
  await expect
    .element(connection)
    .toHaveAccessibleName(
      "Dashboard connection: updates received since return",
    );
  await expect.poll(shownAsset).toBe("/icon-64.png");
  expect(loads).toEqual([firstURL]);

  visibility.mockReturnValue("hidden");
  document.dispatchEvent(new Event("visibilitychange"));
  visibility.mockReturnValue("visible");
  document.dispatchEvent(new Event("visibilitychange"));
  await expect
    .element(connection)
    .toHaveAccessibleName(
      "Dashboard connection: awaiting updates since return",
    );
  await expect.poll(shownAsset).toBe("/icon-64.png");
  await vi.advanceTimersByTimeAsync(1);
  await expect.poll(() => checks.asked()).toBe(3);
  checks.answer(2);
  await expect.poll(shownAsset).toMatch(/^\/opendough-knead\.svg\?play=/);
  const replay = mark();
  if (replay === null) throw new Error("Expected the returning product mark.");
  await expect.poll(() => replay.naturalWidth).toBe(256);
  const replayURL = replay.currentSrc;
  expect(replayURL).not.toBe(firstURL);
  await expect.poll(() => loads).toEqual([firstURL, replayURL]);
  await expectPlaybackToFinish(2);
  expect(loads).toEqual([firstURL, replayURL]);
});
