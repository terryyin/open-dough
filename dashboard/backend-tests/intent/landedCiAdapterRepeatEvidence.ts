import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { vi } from "vitest";
import * as githubActions from "../../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-actions.mjs";
import { answeredCommandAttempts } from "../../../Distribution/src/skills/dough-execute-plan/scripts/ci-command-attempts.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { ciConfiguration } from "../../server/baseCiJudgment.ts";
import { ciAdapterProofReader } from "../../server/ciAdapterProof.ts";
import { followUpAnswer } from "../../server/ciFollowUpBoundary.ts";
import { collectCiFollowUps } from "../../server/ciFollowUpCollection.ts";
import {
  adapterRepeatProvider,
  type AdapterRepeatOperations,
} from "../../server/ciFollowUpAdapterProvider.ts";
import { followUpKey } from "../../server/ciFollowUpStore.ts";
import { landingCompletesStory } from "../../server/completedStoryCapture.ts";
import { readIntentCiProof } from "../../server/intentCiProofRead.ts";
import { collectProjectLandedCi } from "../../server/landedCiCollection.ts";
import { keptLandedCiHistory } from "../../server/landedCiHistoryStore.ts";
import { updateProjectHistory } from "../../server/landedCiKeepEvidence.ts";
import type { CiProofEntry } from "../../src/ciProof.ts";
import { buildKeyOf } from "../../src/landedCiBuildKey.ts";
import { recordRepeatReceipt } from "./landedCiRepeatReceipt.ts";
import { readRepeatLedger, source } from "./landedCiRepeatTestData.ts";

vi.mock(
  import("../../../Distribution/src/skills/dough-execute-plan/scripts/ci-github-actions.mjs"),
  async (original) => ({
    ...(await original()),
    repeatGitHubWorkflow: vi.fn(() =>
      Promise.reject(new Error("Unexpected GitHub repeat")),
    ),
  }),
);

type Attempt = ReturnType<
  ReturnType<typeof makeMe.aCiAdapterAttempt.with>["please"]
>;
export type RepeatChanges = Partial<Attempt> & {
  without?: readonly ("startedAt" | "completedAt")[];
};
type Rebuild = AdapterRepeatOperations["rebuild"];
type AttemptSubject = Parameters<Rebuild>[2];

function adapterProofSummary(
  attempt: Pick<Attempt, "attemptId" | "sha">,
  entries: readonly CiProofEntry[] = [
    makeMe.aCiProofEntry
      .at("tests")
      .holding(
        makeMe.aCiProofEvidence
          .inUnit("case")
          .counting(1000, 0, 3)
          .inParts(1)
          .please(),
      )
      .please(),
  ],
) {
  return makeMe.aCiProofSummary
    .inRepository(source.repository)
    .ofAdapterAttempt({
      attemptId: String(attempt.attemptId),
      revision: attempt.sha,
    })
    .withEntries(...entries)
    .please();
}

function adapterPredecessors(
  landing: Awaited<ReturnType<typeof recordRepeatReceipt>>["landing"],
) {
  const history = makeMe.aLandedCiHistory;
  const attempts = [0, 1, 2, 3, 4].map((index) => {
    const sha = (index + 1).toString(16).padStart(40, "0");
    const attempt = makeMe.aCiAdapterAttempt
      .passed({
        runId: `pipeline/prior-${index}`,
        attemptId: `attempt:prior-${index}`,
        sha,
        branch: source.ref,
        check: "all-checks",
        context: "push",
        startedAt: `2026-11-10T0${index}:00:00Z`,
        completedAt: `2026-11-10T0${index}:01:40Z`,
      })
      .please();
    const prior = makeMe.aLaunchLanding
      .comparing({ base: landing.base, revision: sha })
      .deliveredAs({
        delivery: landing.delivery,
        receipt: `bbbbbbbb-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      })
      .receivedAt(attempt.completedAt)
      .please();
    const build = makeMe.aKeptBuild
      .with({
        revision: sha,
        state: "pass",
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
        adapterAttempt: { runId: attempt.runId, attemptId: attempt.attemptId },
        proof: { kind: "summary", summary: adapterProofSummary(attempt) },
      })
      .please();
    history.recording(prior, buildKeyOf(build), build);
    return attempt;
  });
  return {
    attempts,
    history: history
      .inTrunkOrder([...attempts.map(({ sha }) => sha), landing.revision])
      .please(),
  };
}

export async function adapterRepeatEvidence({
  originalAttemptId = "attempt:original",
  repeatIdentity = { runId: "pipeline/repeat", attemptId: "attempt:repeat" },
  rebuild = true,
  originalProof,
}: {
  originalAttemptId?: string | number;
  repeatIdentity?: Pick<Attempt, "runId" | "attemptId">;
  rebuild?: boolean;
  originalProof?: readonly CiProofEntry[];
} = {}) {
  const kept = await recordRepeatReceipt();
  const { home, repository, landing, workspace } = kept;
  const key = followUpKey(source.id, landing);
  const configure = (
    enabled: boolean,
    command: readonly string[] = ["adapter"],
  ) => {
    mkdirSync(path.join(repository, ".planning"), { recursive: true });
    writeFileSync(
      path.join(repository, ".planning/open-dough.json"),
      JSON.stringify(
        makeMe.projectCiSettings
          .with({
            ciAdapter: command,
            ...(enabled ? { ciRebuild: command } : {}),
          })
          .please(),
      ),
    );
  };
  configure(rebuild);
  const original = makeMe.aCiAdapterAttempt
    .passed({
      runId: "pipeline/original",
      attemptId: originalAttemptId,
      sha: landing.revision,
      branch: source.ref,
      check: "all-checks",
      context: "push",
      startedAt: "2026-11-10T06:00:00Z",
      completedAt: "2026-11-10T06:01:45Z",
      url: "https://ci.invalid/original",
    })
    .please();
  const accepted = { ...repeatIdentity, sha: original.sha };
  const priors = adapterPredecessors(landing);
  await updateProjectHistory(source.id, () => priors.history, home);
  let includeOriginal = true;
  let repeat: Attempt | undefined;
  const proofs = new Map<string, ReturnType<typeof adapterProofSummary>>();
  if (originalProof !== undefined)
    proofs.set(
      String(original.attemptId),
      adapterProofSummary(original, originalProof),
    );
  const attempts = () => [
    ...(repeat ? [repeat] : []),
    ...(includeOriginal ? [original] : []),
    ...priors.attempts,
  ];
  const discover: AdapterRepeatOperations["discover"] = ({ branch }) =>
    Promise.resolve({
      attempts: answeredCommandAttempts(attempts(), branch) as unknown[],
      queue: undefined,
    });
  const proof = vi.fn(
    (...[, , subject]: [readonly string[], unknown, AttemptSubject]) => {
      const asked = attempts().find(
        (attempt) =>
          attempt.runId === subject.runId &&
          String(attempt.attemptId) === String(subject.attemptId) &&
          attempt.sha === subject.sha,
      );
      return Promise.resolve(
        asked === undefined
          ? { unavailable: "No proof for an unnamed attempt" }
          : {
              summary:
                proofs.get(String(asked.attemptId)) ??
                adapterProofSummary(asked),
            },
      );
    },
  );

  const github = vi.fn((args: readonly string[]) =>
    Promise.reject(new Error(`Unexpected GitHub read: ${args.join(" ")}`)),
  );
  const githubRepeat = vi.mocked(githubActions.repeatGitHubWorkflow);
  githubRepeat.mockClear();
  let adapter = ciAdapterProofReader(proof);
  const signal = new AbortController().signal;
  await collectProjectLandedCi(
    { source, receipts: [landing], repository, home, stopped: signal },
    {
      runs: {
        github,
        adapter: {
          discover,
          jobs: () => Promise.resolve({ unavailable: "No job graph" }),
        },
      },
      proofs: { adapter },
    },
  );
  const history = await keptLandedCiHistory(source.id, home);
  const rebuildRequests: {
    operation: "rebuild";
    check: Parameters<Rebuild>[1];
    attempt: AttemptSubject;
  }[] = [];
  let submit: Rebuild = () =>
    Promise.resolve({ result: "accepted", attempt: accepted });
  const operations: AdapterRepeatOperations = {
    discover,
    rebuild: (command, check, attempt, options) => {
      rebuildRequests.push({ operation: "rebuild", check, attempt });
      return submit(command, check, attempt, options);
    },
    readProof: (source, subject, signal) =>
      readIntentCiProof(source, subject, signal, () => repository, { adapter }),
  };
  return {
    home,
    repository,
    landing,
    workspace,
    history,
    original,
    accepted,
    proof,
    rebuildRequests,
    githubRepeat,
    configure,
    answerRebuild(answer: Rebuild) {
      submit = answer;
    },
    setProof(
      attempt: Pick<Attempt, "attemptId" | "sha">,
      entries: readonly CiProofEntry[],
    ) {
      proofs.set(
        String(attempt.attemptId),
        adapterProofSummary(attempt, entries),
      );
    },
    omitOriginal() {
      includeOriginal = false;
    },
    restartReader() {
      adapter = ciAdapterProofReader(proof);
    },
    setRepeat(
      seconds?: number,
      { without = [], ...changes }: RepeatChanges = {},
    ) {
      const facts: Attempt = {
        ...accepted,
        branch: source.ref,
        check: "all-checks",
        context: "push",
        outcome: seconds === undefined ? "pending" : "success",
        url: "https://ci.invalid/repeat",
        ...(seconds === undefined
          ? {}
          : {
              startedAt: "2026-11-10T07:00:00Z",
              completedAt: new Date(
                Date.parse("2026-11-10T07:00:00Z") + seconds * 1000,
              ).toISOString(),
            }),
        ...changes,
      };
      if (without.includes("startedAt")) delete facts.startedAt;
      if (without.includes("completedAt")) delete facts.completedAt;
      repeat = makeMe.aCiAdapterAttempt.with(facts).please();
    },
    collect(signal = new AbortController().signal) {
      const settings = ciConfiguration(repository);
      return collectCiFollowUps({
        source,
        history,
        home,
        signal,
        configuredProvider: () =>
          settings.rebuild === undefined
            ? undefined
            : adapterRepeatProvider(
                source,
                repository,
                operations,
                settings.adapter,
                settings.rebuild,
              ),
        retainedProvider: () =>
          adapterRepeatProvider(source, repository, operations),
        matchesStoryCompletion: async (identity, capture, signal) =>
          (await landingCompletesStory(
            source,
            identity,
            capture,
            { remote: capture.remote, target: source.ref },
            signal,
          )) === "matched",
      });
    },
    async read() {
      const ledger = await readRepeatLedger(home);
      const { cards } = await followUpAnswer(
        source,
        ledger,
        new AbortController().signal,
      );
      return { cards, request: ledger.landings[key]?.request };
    },
    async request() {
      return (await readRepeatLedger(home)).landings[key]?.request;
    },
  };
}
