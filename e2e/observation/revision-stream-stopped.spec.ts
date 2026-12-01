// A streaming Board whose held stream is stopped or whose listing fails over
// the stream: lost freshness with the snapshot kept, reopens at the pace, and
// a replaced server across a new revision catches up; a 504 listing leaves the
// watched branch shown. Both cases leave stream slots free.

import { remoteBranchHead } from "../../dashboard/server/gitTargetFetch.ts";
import { defaultRepository } from "../../dashboard/test-support/publishedOriginBasics.ts";
import { gitHubRepositoryUrl } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { connect, createServer, type Socket } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  expect,
  githubFor,
  test as base,
} from "../../dashboard/test-support/dashboardTest.ts";
import {
  expectSettledPage,
  parts,
  shortRevision,
} from "../../dashboard/test-support/dashboardPage.ts";
import { passPageMs } from "../../dashboard/test-support/autoRefreshJourney.ts";
import {
  expectLostFreshnessProblem,
  expectStreamOpenGapsAtLeastPace,
  isRevisionStream,
  openStreamingAtA,
  streamServerEnv,
  untilStreamingAt,
} from "../../dashboard/test-support/revisionStreamJourney.ts";
import {
  titlesOfA,
  titlesOfB,
} from "../../dashboard/test-support/refreshJourney.ts";
import { openedSettled } from "../../dashboard/test-support/branchRefreshJourney.ts";
import { disconnectOriginThroughServedHomes } from "../../dashboard/test-support/support/fixtureOriginRoute.ts";
import {
  onBranch,
  repository,
} from "../../dashboard/test-support/branchProgressRecords.ts";
import { checkIntervalMs } from "../../dashboard/src/revisionCheckSchedule.ts";
import { revisionStreamSilenceMs } from "../../dashboard/src/revisionStreamSchedule.ts";
import {
  sharedDashboardBuild,
  startDashboardServer,
  type DashboardServer,
} from "../../dashboard/test-support/support/dashboardServer.ts";
import type { FakeGitHub } from "../../dashboard/test-support/support/fakeGitHub.ts";
import { signal } from "../../dashboard/test-support/support/processGroup.ts";
import { ConnectionMark } from "./connectionMark.ts";

const test = base.extend<{
  machine: string;
  browserAddress: {
    url: string;
    disconnect(): void;
    forwardTo(dashboard: DashboardServer): void;
  };
}>({
  // Playwright's fixture API requires the empty destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  machine: async ({}, use) => {
    const machine = mkdtempSync(path.join(tmpdir(), "dough-stream-stopped-"));
    await use(machine);
    rmSync(machine, { recursive: true, force: true });
  },
  // Hold the page's origin across preview process restarts. The previews
  // each bind a new port and still serve every byte the browser sees.
  browserAddress: async ({ dashboard }, use) => {
    let target: URL | undefined = new URL(dashboard.baseURL);
    const sockets = new Set<Socket>();
    const listener = createServer((client) => {
      if (target === undefined) {
        client.destroy();
        return;
      }
      const upstream = connect(Number(target.port), target.hostname);
      sockets.add(client);
      client.on("close", () => {
        sockets.delete(client);
        upstream.destroy();
      });
      upstream.on("close", () => client.destroy());
      client.on("error", () => upstream.destroy());
      upstream.on("error", () => client.destroy());
      client.pipe(upstream).pipe(client);
    });
    await new Promise<void>((resolve, reject) => {
      listener.once("error", reject);
      listener.listen(0, "127.0.0.1", resolve);
    });
    try {
      const address = listener.address();
      if (address === null || typeof address === "string") {
        throw new Error("The browser listener has no TCP address");
      }
      await use({
        url: `http://127.0.0.1:${String(address.port)}`,
        disconnect: () => {
          target = undefined;
          for (const socket of sockets) socket.destroy();
        },
        forwardTo: (server) => {
          target = new URL(server.baseURL);
        },
      });
    } finally {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => {
        listener.close(() => {
          resolve();
        });
      });
    }
  },
  baseURL: async ({ browserAddress }, use) => {
    await use(browserAddress.url);
  },
});

test.use({ preholdRevisionStreamSlots: false });

// Each open answers immediately. Keep the next server tick beyond the real
// test timeout, so no queued answer can restart the client's fake countdown.
const stoppedStreamEnv = {
  DOUGH_REVISION_STREAM_MS: String(revisionStreamSilenceMs),
};
const stoppedStreamTest = test.extend({ extraEnv: stoppedStreamEnv });
const fastStreamTest = test.extend({ extraEnv: streamServerEnv });

async function replacePreview(
  dashboard: DashboardServer,
  github: FakeGitHub,
  machine: string,
): Promise<DashboardServer> {
  await dashboard.close();
  return startDashboardServer({
    mode: "preview",
    prebuilt: sharedDashboardBuild,
    github,
    machine,
    extraEnv: stoppedStreamEnv,
  });
}

stoppedStreamTest(
  "a stopped stream shows lost freshness within 45s with R kept; reopens at the pace; a replaced server across R' catches up",
  async ({
    page,
    afterGitHubStops,
    dashboard,
    github,
    machine,
    browserAddress,
  }) => {
    const origin = await openStreamingAtA(page, afterGitHubStops);
    const { A: revisionA, B: revisionB } = origin.revisions;
    expect(
      await remoteBranchHead(
        gitHubRepositoryUrl(defaultRepository),
        "refs/heads/main",
        {
          cwd: dashboard.home,
          env: { HOME: dashboard.home },
          maxBuffer: 4096,
        },
      ),
    ).toBe(revisionA);
    await new ConnectionMark(page).shows("connected");
    const { problem, retrievedAt, readRevision } = parts(page);
    const retrievedA = (await retrievedAt.getAttribute("datetime")) ?? "";
    expect(retrievedA).not.toBe("");
    await expect(readRevision).toContainText(shortRevision(revisionA));

    await test.step("SIGSTOP: 45s of page time shows today's failed-check problem with R kept", async () => {
      signal(-dashboard.pid, "SIGSTOP");
      await passPageMs(page, revisionStreamSilenceMs);
      await expectLostFreshnessProblem(page, retrievedA, titlesOfA);
    });

    await test.step("reopen attempts come no more often than the pace", async () => {
      signal(-dashboard.pid, "SIGKILL");
      browserAddress.disconnect();
      // Land the reopen scheduled by the silence loss, and let it fail closed.
      const failedReopen = page.waitForEvent("requestfailed", (request) =>
        isRevisionStream(request.url()),
      );
      await passPageMs(page, checkIntervalMs);
      await failedReopen;
      await expectStreamOpenGapsAtLeastPace(page);
    });

    let replacement: DashboardServer | undefined;
    try {
      await test.step("replaced server across R': first answer names R', page reads it, problem clears", async () => {
        origin.advanceTo("B");
        const replacedStream = untilStreamingAt(page, revisionA);
        replacement = await replacePreview(dashboard, github, machine);
        expect(
          await remoteBranchHead(
            gitHubRepositoryUrl(defaultRepository),
            "refs/heads/main",
            {
              cwd: replacement.home,
              env: { HOME: replacement.home },
              maxBuffer: 4096,
            },
          ),
        ).toBe(revisionB);
        browserAddress.forwardTo(replacement);
        await passPageMs(page, checkIntervalMs);
        await expectSettledPage(page, titlesOfB);
        await expect(readRevision).toContainText(shortRevision(revisionB));
        await expect(problem).toHaveCount(0);
        await replacedStream;
      });
    } finally {
      await replacement?.close();
    }
  },
);

fastStreamTest(
  "a failed Git probe over the stream leaves the watched branch shown",
  async ({ page, afterGitHubStops }) => {
    const { origin, progress } = await openedSettled(page, afterGitHubStops, {
      whenOpening: (revision) => untilStreamingAt(page, revision),
    });
    await expect(progress).not.toContainText("no longer published");
    const restore = disconnectOriginThroughServedHomes(
      githubFor(page),
      origin.repoDir,
      repository,
    );
    try {
      await expect(parts(page).problem).toContainText(
        "Published work could not be read",
      );
      await expect(progress).toContainText("6 of 8 slices recorded complete");
      await expect(progress).not.toContainText("no longer published");
      await expect(page.getByRole("article", { name: onBranch })).toBeVisible();
    } finally {
      restore();
    }
  },
);
