// The request the machine's ledger holds and the requests the provider saw.
import { readFollowUpLedger } from "./ciFollowUpScenario.ts";
import type { DashboardServer } from "./dashboardServer.ts";
import type { FakeGitHub } from "./fakeGitHub.ts";

// The request the machine's ledger holds for `run`, as collection left it.
export const savedRepeatRequest = (
  server: Pick<DashboardServer, "home">,
  run: number,
) =>
  Object.values(readFollowUpLedger(server).landings).find(
    (landing) => landing.request?.original.runId === run,
  )?.request;

// The runs the provider was asked to rerun, in the order it was asked.
export const rerunRuns = (github: FakeGitHub) =>
  github.calls.flatMap(({ request }) =>
    request.kind === "actions-workflow-rerun" ? [request.runId] : [],
  );
