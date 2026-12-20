// Which cloud launches the dashboard admits, read afresh from published Git.
// An admitted one runs on the revision it was judged at. A refused one reaches
// no host and takes no work.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  queuedSeedWithDependency,
  reviewedStorySeed,
  storyA,
  storyB,
} from "../../../Distribution/tests/support/queued-repository.mjs";
import type { RevisionFacts } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { acceptLaunchRequest } from "../../server/agentLaunchAccept.ts";
import { admittedLaunchRequest } from "../../server/agentLaunchAdmission.ts";
import type { AttemptRun } from "../../server/launchAttemptSettlement.ts";
import { LaunchAttemptOwner } from "../../server/launchAttemptOwner.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import {
  endFakeGh,
  fakeGhEnv,
  installFakeGh,
} from "../../test-support/support/fakeGh.ts";
import { startFakeGitHub } from "../../test-support/support/fakeGitHub.ts";
import {
  repositoryDeciding,
  storyAPlanDeciding,
} from "../../test-support/support/queuedStories.ts";
import { serveOriginBaseCi } from "../../test-support/support/serveOriginBaseCi.ts";
import { originState } from "../../test-support/support/startOrigin.ts";
import { cloudSubmissionCase, source } from "../support/cloudSubmissionCase.ts";

const cloudRequest = (workflow: "execution" | "refinement") => ({
  source: source.id,
  identity: storyA.identity,
  title: storyA.title,
  workflow,
  host: "codex",
  location: "cloud",
});

async function cloudStart(
  repository?: Parameters<typeof cloudSubmissionCase>[0],
) {
  // Before the machine's deep temporary directory, too long for its socket.
  const ghRoot = mkdtempSync(path.join(tmpdir(), "dough-cloud-gh-"));
  const gh = installFakeGh(ghRoot);
  const machine = await cloudSubmissionCase(repository);
  const owner = new LaunchAttemptOwner();
  const refresh = new ProjectRefresh();
  onTestFinished(async () => {
    owner.close();
    await owner.drain();
    await refresh.close();
  });
  const github = await startFakeGitHub();
  serveOriginBaseCi(github, machine.origin);
  onTestFinished(async () => {
    await endFakeGh(gh);
    await github.close();
    rmSync(ghRoot, { recursive: true, force: true });
  });
  for (const [name, value] of Object.entries(fakeGhEnv(gh, github.url)))
    vi.stubEnv(name, value);
  const run = vi.fn<AttemptRun>(() =>
    Promise.resolve({
      kind: "failed",
      reason: "refused",
      explanation: "This case submits nothing.",
    }),
  );
  const start = (
    workflow: "execution" | "refinement" = "execution",
    extra: object = {},
  ) =>
    acceptLaunchRequest(
      owner,
      source,
      admittedLaunchRequest({ ...cloudRequest(workflow), ...extra }),
      run,
      () => Promise.reject(new Error("Nothing is retained here.")),
      refresh,
    );
  return { ...machine, run, start };
}

type CloudStart = Awaited<ReturnType<typeof cloudStart>>;

async function expectAdmission({ pin, run, start }: CloudStart) {
  expect(await start()).toMatchObject({ kind: "accepted" });
  expect(run).toHaveBeenCalledOnce();
  expect(run.mock.calls[0]?.[0].request).toMatchObject({
    identity: storyA.identity,
    location: "cloud",
    cloudRevision: pin,
  });
}

async function expectRefusal(
  { origin, run, start }: CloudStart,
  reason: string,
  ...request: Parameters<CloudStart["start"]>
) {
  const before = await originState(origin);
  expect(await start(...request)).toMatchObject({
    kind: "failed",
    reason: "start-refused",
    explanation: expect.stringContaining(reason) as string,
  });
  expect(run).not.toHaveBeenCalled();
  expect(await originState(origin)).toEqual(before);
}

test.each([
  {
    plan: "decides Story Branch Mode",
    decisions: ["This plan uses Story Branch Mode."],
  },
  { plan: "decides no mode", decisions: [] },
])(
  "a Ready story whose plan $plan can be executed in the cloud",
  async ({ decisions }) => {
    await expectAdmission(await cloudStart(repositoryDeciding(...decisions)));
  },
);

test.each<[string, string, RevisionFacts]>([
  [
    "a plan deciding Trunk Mode",
    "the story's plan decides Trunk Mode",
    { files: storyAPlanDeciding("This plan uses Trunk Mode.") },
  ],
  [
    "a plan contradicting itself",
    "the story's plan decides both Trunk Mode and Story Branch Mode",
    {
      files: storyAPlanDeciding(
        "This plan uses Trunk Mode.",
        "This plan uses Story Branch Mode.",
      ),
    },
  ],
  [
    "a withdrawn Ready assessment",
    "this story is not Ready",
    {
      files: {
        ".planning/seeds/A.md": reviewedStorySeed(storyA, {
          assessment: "not-ready",
          reasons: ["Scope changed"],
        }),
      },
    },
  ],
  [
    "a blocking dependency",
    "a dependency blocks the story",
    {
      files: {
        ".planning/seeds/A.md": queuedSeedWithDependency(
          storyA,
          makeMe.aSupplierAgreement
            .with({ supplier: storyB, state: "waiting" })
            .please(),
        ),
      },
    },
  ],
])(
  "cloud execution is refused after origin records %s",
  async (change, reason, revision) => {
    const machine = await cloudStart();
    await machine.origin.publishRevision({ message: change, ...revision });

    await expectRefusal(machine, reason);
  },
);

const hostedStartOf = {
  execution:
    ".agents/skills/dough-execute-plan/scripts/execution-hosted-start.mjs",
  refinement:
    ".agents/skills/dough-story-refinement/scripts/preparation-hosted-start.mjs",
};

test.each(["execution", "refinement"] as const)(
  "cloud %s is refused when the published project has no hosted start, whatever is installed here",
  async (workflow) => {
    const machine = await cloudStart();
    const script = hostedStartOf[workflow];
    await machine.origin.publishRevision({
      message: "Publish an older installation",
      remove: [script],
    });
    writeFileSync(path.join(machine.origin.project, script), "installed here");

    await expectRefusal(machine, "needs an Open Dough update", workflow);
  },
);

test("the published hosted start counts when this checkout has none", async () => {
  const machine = await cloudStart();
  rmSync(path.join(machine.origin.project, hostedStartOf.execution));

  await expectAdmission(machine);
});

test.each([
  { choice: "a model", extra: { model: "gpt-5" } },
  { choice: "an effort", extra: { effort: "high" } },
  { choice: "workflow options", extra: { options: ["--trunk"] } },
  {
    choice: "a kept attachment",
    extra: { attachments: ["/tmp/picture.png"] },
  },
])("a cloud request naming $choice is refused", async ({ extra }) => {
  await expectRefusal(
    await cloudStart(),
    "default settings and no attachments",
    "execution",
    extra,
  );
});

test.each([
  {
    claim: "its own published revision",
    extra: { cloudRevision: "a".repeat(40) },
  },
  { claim: "an execution mode", extra: { mode: "trunk" } },
])("a cloud request supplying $claim is malformed", ({ extra }) => {
  expect(() =>
    admittedLaunchRequest({ ...cloudRequest("execution"), ...extra }),
  ).toThrow(expect.objectContaining({ status: 400 }) as Error);
});
