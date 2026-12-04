// Two live dashboards and a CI diagnostic process share one machine,
// synthetic `gh`, fake GitHub and a single GitHub request owner.

import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ownerRecords } from "../../../Distribution/tests/skills/dough-execute-plan/github-request-owner-test-fixtures.mjs";
import {
  developmentBoundary,
  startDashboardServer,
  type DashboardServer,
} from "./dashboardServer.ts";
import { endFakeGh, fakeGhEnv, installFakeGh } from "./fakeGh.ts";
import {
  everyRepository,
  startFakeGitHub,
  type GhCall,
  type RepositoryAnswerer,
} from "./fakeGitHub.ts";
import { keepingOrigin } from "./publishedRepository.ts";
import { requestOwnerWithClock } from "./listingReuseWithOwnerClock.ts";
import { refusedMarker } from "./sharedReads.ts";

const diagnosticEntry = fileURLToPath(
  new URL(
    "../../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-diagnostic.mjs",
    import.meta.url,
  ),
);

export const isWorkflowRead = ({ argv }: GhCall) =>
  argv.some((argument) => argument.includes("/actions/workflows/"));

// Answers the CI engine's workflow read as GitHub does, and every other
// request as `published` does.
export function withWorkflow(
  published: RepositoryAnswerer,
): RepositoryAnswerer {
  return keepingOrigin(
    (call) =>
      isWorkflowRead(call)
        ? Promise.resolve({
            status: 200,
            contentType: "application/json; charset=utf-8",
            body: JSON.stringify({ id: 7001, name: "CI", state: "active" }),
          })
        : published(call),
    published,
  );
}

export type CiRead = {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
};

export async function dashboardsOnOneOwner(controlledOwnerClock: boolean) {
  const machine = mkdtempSync(path.join(tmpdir(), "dough-one-owner-"));
  const github = await startFakeGitHub();
  const owner = controlledOwnerClock
    ? await requestOwnerWithClock(github)
    : undefined;
  const gh = owner?.gh ?? installFakeGh(machine);
  const start = () =>
    startDashboardServer({
      ...developmentBoundary,
      github,
      machine,
      pathPrefix: [gh.binDir],
      requestOwnerRoot: gh.requestOwnerRoot,
    });
  const first = await start();
  const second = await start();
  const open = new Set<DashboardServer>([first, second]);
  const close = async (server: DashboardServer) => {
    if (open.delete(server)) await server.close();
  };
  return {
    github,
    gh,
    first,
    second,
    advanceOwnerClock(milliseconds: number) {
      if (owner === undefined)
        throw new Error("These dashboards share an owner on the system clock.");
      owner.advanceOwnerClock(milliseconds);
    },
    serve: (answerer: RepositoryAnswerer) => {
      github.serve(everyRepository, answerer);
    },
    // Resolves once both servers' earlier requests wait on their `gh` calls.
    async reached() {
      for (const server of open) await refusedMarker(server);
    },
    // The installed diagnostic entry reading the selected workflow, as a
    // process of its own with the dashboards' HOME and `gh`.
    ciWorkflowRead: (entry = diagnosticEntry) =>
      new Promise<CiRead>((resolve) => {
        execFile(
          process.execPath,
          [entry, "workflow", "example/sample-app"],
          {
            env: {
              ...process.env,
              ...fakeGhEnv(gh, github.url),
              HOME: first.home,
            },
          },
          (error, stdout, stderr) => {
            const code = error === null ? 0 : error.code;
            resolve({
              exitCode: typeof code === "number" ? code : -1,
              stdout,
              stderr,
            });
          },
        );
      }),
    // Every owner that ever stood at the endpoint the three share.
    owners: () => ownerRecords(gh.requestOwnerRoot) as { pid: number }[],
    close,
    async closeAll() {
      for (const server of [...open]) await close(server);
      if (owner === undefined) await endFakeGh(gh);
      else await owner.close();
      await github.close();
      rmSync(machine, { recursive: true, force: true });
    },
  };
}
