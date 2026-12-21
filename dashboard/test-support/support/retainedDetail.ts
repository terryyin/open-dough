// Read the real overview, naming every Done session, through the shared wire
// contract. Keep the expected listing independent of the production projection.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type {
  AttemptObservation,
  LaunchWithState,
} from "../../src/agentLaunch.ts";
import { machineSessionsReadSchema } from "../../src/machineSessionsRevision.ts";
import { SessionsAnswerFragments } from "../../server/machineSessionsFragments.ts";
import { everyDoneSession } from "./everyDoneSession.ts";

export function observedSession(
  sessionId: string,
  now: string,
): LaunchWithState {
  const record = makeMe.aLaunchRecord
    .executing({ identity: `SEED-052#${sessionId}`, title: sessionId })
    .inClaudeSession({ sessionId })
    .launchedAt(now)
    .please();
  return makeMe.anObservedLaunch
    .of(record)
    .withSessionState(makeMe.aSessionState.unknown().please())
    .please();
}

export function readOverview(
  records: readonly LaunchWithState[],
  attempts: readonly AttemptObservation[] = [],
  fragments = new SessionsAnswerFragments(),
) {
  const wire = fragments
    .overview(
      makeMe.aMachineAnswer
        .observing(...records)
        .answeringAttempts(...attempts)
        .please(),
    )
    .serialized(everyDoneSession);
  const overview = machineSessionsReadSchema.parse(JSON.parse(wire));
  if ("unchanged" in overview) throw new Error("Expected a full overview");
  return { ...overview, wire };
}

export type AnsweredEntry = Record<string, unknown> & {
  readonly session: { readonly sessionId: string };
  readonly doneAt?: string;
  request: Record<string, unknown>;
  firstInput?: Record<string, unknown>;
};

// An independent Done listing before deferring the report message.
export function withoutRetainedDetail(entry: AnsweredEntry): AnsweredEntry {
  const listed: AnsweredEntry = { ...entry, request: { ...entry.request } };
  const landing = entry["landing"] as
    { readonly identity?: string } | undefined;
  if (landing !== undefined)
    listed["landingListing"] =
      landing.identity === undefined ? {} : { identity: landing.identity };
  delete listed["landing"];
  delete listed["landingReporting"];
  const reporting = listed.request["reporting"] as
    { readonly reference: string } | undefined;
  delete listed.request["reporting"];
  if (entry.firstInput !== undefined) {
    listed.firstInput = { ...entry.firstInput };
    delete listed.firstInput["instruction"];
  }
  if (reporting !== undefined)
    listed["reportingReference"] = reporting.reference;
  return listed;
}
