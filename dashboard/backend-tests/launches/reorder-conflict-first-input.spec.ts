// The first input of a session handed a backlog reorder conflict: the text the
// server composes from the conflict alone, sent by every host where the
// developer's own text goes.
import { expect, test } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import { recordedRequest } from "../../server/hostLaunch.ts";
import { claudeInstruction } from "../../server/hosts/claude/input.ts";
import { codexInput } from "../../server/hosts/codex/input.ts";
import { cursorPrompt } from "../../server/hosts/cursor/prompt.ts";
import { reportingInstruction } from "../../server/reportingInstruction.ts";
import { refuseBlankCursor } from "../../server/unattachedStartupRefusal.ts";
import type { RecordedLaunchRequest } from "../../src/launchRequest.ts";
import type { EstablishedSession } from "../../src/unattachedSession.ts";

const storyIdentity = "SEED-900#resolve-backlog-reorder-conflict";
const askedOn = (host: RecordedLaunchRequest["host"]) =>
  makeMe.aLaunchRequest.adHoc({ host }).resolvingReorderConflict({
    baseRevision: "1a".repeat(20),
    identities: ["SEED-003#third", "SEED-001#first", "SEED-002#second"],
    incoming: "2b".repeat(20),
  });

const conflictText = `Resolve this backlog reorder conflict.

A developer drafted a new order for the queued stories on the dashboard's Board. The order on origin had changed meanwhile, and saving could not combine the two.

- Base revision, where the draft started: 1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a1a
- Incoming revision, where saving met the conflict: 2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b2b
- Drafted order, first to last:
  1. SEED-003#third
  2. SEED-001#first
  3. SEED-002#second

Fetch trunk. Starting from the Backlog list at the base revision, work out each side's moves: the draft's moves give the drafted order, and origin's moves give the order on fetched trunk. A move is one story and the stories it passed. Use the fewest moves that explain the change; when two readings are equal, take the story that moved up. From A, B, C, the order B, A, C means that B moved above A.

Compare only stories queued both at the base revision and on fetched trunk. Stories added, taken, finished or removed since then stay as trunk has them. Drop a drafted move of a story that is no longer queued.

Publish on your own only an order that keeps every move of the draft and every move of origin, and keeps each unfinished prerequisite before its dependent. Start from trunk's order and change only what the drafted moves need. Place the stories with the installed dough-product-backlog skill on freshly fetched trunk. Fetch again right before publishing, and if trunk's order changed, work the order out again. Change no other backlog entry.

Ask when both sides moved the same story to different places, or when no order meets that rule for another reason. C just above B on one side and C first on the other are different places, even though C is above B in both. Publish nothing yet. Name the disputed stories and where each side put them, propose an order, and wait for the developer's answer in this session. Then publish the order they chose. This task stays Taken until that order is published.

When nothing is disputed and no drafted move is left to make, publish no order and say so.

Then complete this task through dough-story-wrap-up without asking for confirmation. This message authorizes publishing that order and completing the task. If you cannot publish or finish, leave the task Taken and say what stopped you.`;

const established: EstablishedSession = {
  workspace: "/open-dough/.worktrees/resolve-backlog-reorder-conflict",
  role: "isolated",
  branch: "claude/resolve-backlog-reorder-conflict",
  remote: "origin",
  target: "main",
  landing: "auto-land",
};
const handoff = {
  established: { establishedSession: established },
  formatted: "Established session: the isolated workspace",
};
const { workspace } = established;

const sentBy: Record<
  RecordedLaunchRequest["host"],
  (request: RecordedLaunchRequest) => unknown
> = {
  claude: (request) => claudeInstruction(request, handoff.formatted),
  codex: (request) =>
    codexInput(request, workspace, {
      handoff,
      workspace: { path: workspace, shown: workspace },
    }),
  cursor: (request) => cursorPrompt(request, handoff),
};

for (const host of ["claude", "codex", "cursor"] as const) {
  test(`${host} is sent the conflict and its rule after the established session, reporting and Taken story`, () => {
    const request = {
      ...recordedRequest(
        admittedLaunchRequest(askedOn(host).please()),
        new Date(2026, 8, 30, 14, 32),
      ),
      storyIdentity,
      reporting: {
        origin: "http://127.0.0.1:4173",
        reference: "22222222-2222-4222-8222-222222222222",
        command: "'node' '/installed/dashboard-completion.mjs'",
      },
    };
    const reporting = reportingInstruction(request);
    const text = [
      handoff.formatted,
      reporting,
      `Taken story: ${storyIdentity}`,
      conflictText,
    ].join("\n\n");

    expect(reporting).toBeDefined();
    expect(sentBy[host](request)).toEqual(
      host === "codex" ? [{ type: "text", text }] : text,
    );
  });
}

test("a chosen Cursor model is not refused as a blank session", () => {
  const request = admittedLaunchRequest(
    askedOn("cursor").requestingModel("gpt-5.2").please(),
  );
  if (request.workflow !== "ad-hoc") throw new Error("expected an ad hoc one");

  expect(refuseBlankCursor(request)).toBeUndefined();
});
