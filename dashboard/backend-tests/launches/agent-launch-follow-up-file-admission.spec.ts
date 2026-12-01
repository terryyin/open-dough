// Start admits a file follow-up on a Done story's landed run, published
// completion or published sessions reviewed together only when the file, and
// any named line on its side, belongs to that comparison's Git text, before
// acceptance reaches the host. Named admissions reuse the comparison at the
// same synced trunk. Page composed context: agent-launch-follow-up-forged-context.spec.ts.
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { aDoneStoryStart, storyA } from "../support/doneStoryStart.ts";
import { gitTrace2Starts } from "../support/gitTrace2Starts.ts";

const literalPath = "[literal]*.txt";

test("a file follow-up on a launch's landed run admits and names its comparison", async () => {
  const { revision, tree, received, startAt, retainedLanding, keep } =
    await aDoneStoryStart();
  const base = revision("claim");
  const run = retainedLanding(storyA, { base, revision: tree });
  keep(run);

  const accepted = await startAt(
    makeMe.aFileFollowUp
      .onLandedRunOf(run.record)
      .at({ path: literalPath, line: 1, side: "new" })
      .please(),
  );

  expect(accepted.kind, JSON.stringify(accepted)).toBe("accepted");
  const input = received[0]?.input ?? "";
  expect(input).toContain(`- Path: ${literalPath}`);
  expect(input).toContain(`Landed run ${base} → ${tree}`);
  expect(input).toContain("- Line: 1");
  expect(input).toContain("- Side: new");
});

test("a file, line or side outside the published completion is refused before acceptance", async () => {
  const { publishedFileAt, received, startAt, refusal } =
    await aDoneStoryStart();
  const { file: valid } = await publishedFileAt(literalPath, {
    line: 1,
    side: "new",
  });

  for (const { change, message } of [
    {
      change: { path: "never-in-comparison.txt" },
      message:
        "The file or comparison does not belong to this published completion.",
    },
    {
      change: { line: 9_999, side: "new" as const },
      message: "The line or side does not belong to this comparison.",
    },
    {
      change: { line: 1, side: "old" as const },
      message: "The line or side does not belong to this comparison.",
    },
  ])
    expect(await refusal(startAt({ ...valid, ...change }))).toMatchObject({
      status: 409,
      message,
    });

  expect((await startAt(valid)).kind).toBe("accepted");
  expect(received).toHaveLength(1);
});

test("file follow-ups reuse the published completion until origin advances and syncs", async () => {
  const { home, publishedFileAt, publishLanding, startAt } =
    await aDoneStoryStart();
  const trace = path.join(home, "completion-git-trace.json");
  vi.stubEnv("GIT_TRACE2_EVENT", trace);
  // Each derivation of the comparison reads the completion's done record once.
  const doneRecordReads = async () =>
    (await gitTrace2Starts(trace)).filter(
      ([command, object]) =>
        command === "show" && object?.includes(":.planning/done/") === true,
    ).length;
  const { file } = await publishedFileAt(literalPath);

  expect((await startAt(file)).kind).toBe("accepted");
  expect(await doneRecordReads()).toBe(1);
  expect((await startAt(file)).kind).toBe("accepted");
  expect(await doneRecordReads()).toBe(1);

  await publishLanding();
  expect((await startAt(file)).kind).toBe("accepted");
  expect(await doneRecordReads()).toBe(2);
});

test("a file follow-up on sessions reviewed together admits only their combined pair and names them together", async () => {
  const start = await aDoneStoryStart();
  const { tree, received, startAt, refusal, advance } = start;
  const execution = {
    base: tree,
    candidate: await advance({ [literalPath]: "execution\n" }),
  };
  const fix = {
    base: execution.candidate,
    candidate: await advance({ [literalPath]: "fixed\n" }),
  };
  const executionSession = await start.publishSession(
    storyA.identity,
    execution,
  );
  const fixSession = await start.publishSession(storyA.identity, fix);
  const file = {
    published: executionSession,
    together: [fixSession],
    path: literalPath,
    baseline: execution.base,
    tree: fix.candidate,
  };

  expect(
    await refusal(startAt({ ...file, tree: execution.candidate })),
  ).toMatchObject({
    status: 409,
    message:
      "The file or comparison does not belong to these sessions' published changes.",
  });

  expect((await startAt(file)).kind).toBe("accepted");
  expect(received[0]?.input ?? "").toContain(
    `Published sessions ${executionSession}, ${fixSession} together`,
  );
});
