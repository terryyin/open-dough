import { createElement } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { makeMe } from "../../../Distribution/tests/support/pageMakeMe.mjs";
import { IntentCiComparisonPreference } from "../../src/IntentCiComparisonPreference.tsx";
import { IntentCiEvidenceProvider } from "../../src/IntentCiEvidence.tsx";
import { IntentCiStatus } from "../../src/IntentCiStatus.tsx";
import type { IntentCiReadSource } from "../../src/intentCiReadSource.ts";
import {
  IntentReadRecoveryOfItsOwn,
  noteFailedIntentRead,
} from "../../src/intentReadRecovery.tsx";
import { ProjectIntentReadingPlace } from "../../src/pageIntentReading.tsx";
import { PageReadsOnPage } from "../../src/pageReads.tsx";
import type { PublishedWork } from "../../src/publishedWork.ts";
import { mountComponent } from "../../test-support/component-mount/mountComponent.ts";
import { pageReadsSupplying } from "../../test-support/component-mount/unreadPageReads.ts";
import { proofOfJudgedRun } from "./intent-attempt-proof-fixtures.ts";
import { ciReadsOf } from "./intent-ci-evidence-page.tsx";
import {
  inertCiReads,
  judgedRun,
  judgedStatus,
  openDoughSource,
} from "./intent-ci-status-fixtures.ts";
import {
  advanceToJustBefore,
  onRecoveryClock,
  setDocumentVisibility,
} from "./intent-read-recovery-page.tsx";

function mountEvidence(
  reads: IntentCiReadSource,
  work: PublishedWork,
  identity?: string,
) {
  const evidence = createElement(IntentCiEvidenceProvider, {
    source: work.source,
    work,
    selectedIdentity: identity,
    active: true,
    children: createElement(IntentCiStatus),
  });
  const place = createElement(ProjectIntentReadingPlace, {
    project: work.source.id,
    story: identity,
    children: createElement(IntentCiComparisonPreference, {
      children: evidence,
    }),
  });
  return mountComponent(
    createElement(PageReadsOnPage, {
      reads: pageReadsSupplying({ ci: reads }),
      children: createElement(IntentReadRecoveryOfItsOwn, { children: place }),
    }),
  );
}

const showWait = (at: Date) =>
  page.getByText(`Waiting for GitHub until ${at.toLocaleString()}.`, {
    exact: true,
  });

function githubHold(reading: string, seconds: number) {
  const held = makeMe.aRateLimitedIntentReply
    .reading(reading)
    .resumingIn(seconds)
    .please();
  if (held.limited === undefined) throw new Error("Expected a GitHub wait.");
  return { held, until: held.limited.resumesAt };
}

test("an open Done comparison waits until GitHub's later retry time and reads once", async () => {
  onRecoveryClock();
  const story = makeMe.aComparedStory.please();
  const reads = ciReadsOf(story);
  const { held, until } = githubHold("CI comparison", 60);
  const askedAt: number[] = [];
  reads.answers.comparison = () => {
    askedAt.push(Date.now());
    if (askedAt.length === 1) throw held;
    return story.answer;
  };
  await mountEvidence(reads.source, story.work, story.identity);
  await expect.element(showWait(until)).toBeVisible();

  const later = githubHold("another GitHub detail", 120);
  const laterUntil = later.until;
  noteFailedIntentRead(later.held);
  await expect.element(showWait(laterUntil)).toBeVisible();
  await expect.element(showWait(until)).not.toBeInTheDocument();
  await advanceToJustBefore(laterUntil.getTime());
  expect(askedAt).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  await expect.poll(() => askedAt.slice(1)).toEqual([laterUntil.getTime()]);
  await expect.element(showWait(laterUntil)).not.toBeInTheDocument();
  await expect
    .element(
      page.getByRole("heading", { name: "Baseline compared with Landed" }),
    )
    .toBeVisible();
});

test("held CI status and its kept run's proof each read once when GitHub resumes", async () => {
  onRecoveryClock();
  const { held, until } = githubHold("CI status", 60);
  const proofHold = githubHold("CI proof", 60).held;
  const kept = judgedStatus("main", "failed", judgedRun.revision, "Add login", {
    ...judgedRun,
    freshness: "kept",
    runBranch: "main",
    runUrl: "https://ci.invalid/runs/41",
  });
  const fresh = judgedStatus(
    "main",
    "failed",
    judgedRun.revision,
    "Add login",
    {
      ...judgedRun,
      checkedAt: "2026-11-05T12:01:00.000Z",
      runBranch: "main",
      runUrl: "https://ci.invalid/runs/41",
    },
  );
  const proofAnswer = proofOfJudgedRun([
    makeMe.aCiProofEntry.at("tests").counting(3, "case").please(),
  ]);
  const readProof = vi
    .fn<IntentCiReadSource["readProof"]>()
    .mockRejectedValueOnce(proofHold)
    .mockResolvedValue(proofAnswer);
  const askedAt: number[] = [];
  const reads = inertCiReads({
    readStatus: () => {
      askedAt.push(Date.now());
      return askedAt.length === 1
        ? Promise.reject(held)
        : Promise.resolve(fresh);
    },
    readKeptStatus: () => Promise.resolve(kept),
    readProof,
  });
  const work = makeMe.aPublishedWork
    .of(openDoughSource)
    .at(kept.revision)
    .please();
  await mountEvidence(reads, work);
  await expect.poll(() => showWait(until).elements()).toHaveLength(2);
  await expect
    .element(page.getByText("Previously retrieved", { exact: false }))
    .toBeVisible();

  await advanceToJustBefore(until.getTime());
  expect(askedAt).toHaveLength(1);
  expect(readProof).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  await expect.poll(() => askedAt.slice(1)).toEqual([until.getTime()]);
  await expect.element(showWait(until)).not.toBeInTheDocument();
  await expect
    .element(page.getByText("Previously retrieved", { exact: false }))
    .not.toBeInTheDocument();
  await expect
    .element(page.getByRole("table", { name: "CI proof by declared entry" }))
    .toBeVisible();
  expect(readProof).toHaveBeenCalledTimes(2);
  expect(readProof.mock.calls[1]?.[1]).toEqual(judgedRun);
});

test("a held CI proof waits while hidden and reads once when visible after GitHub resumes", async () => {
  onRecoveryClock();
  const { held, until } = githubHold("CI proof", 60);
  const response = proofOfJudgedRun([
    makeMe.aCiProofEntry.at("tests").counting(3, "case").please(),
  ]);
  const work = makeMe.aPublishedWork
    .of(openDoughSource)
    .at(judgedRun.revision)
    .please();
  const status = judgedStatus("main", "failed", work.revision, "Add login", {
    ...judgedRun,
    runBranch: "main",
    runUrl: "https://ci.invalid/runs/41",
  });
  const readProof = vi
    .fn<IntentCiReadSource["readProof"]>()
    .mockRejectedValueOnce(held)
    .mockResolvedValue(response);
  await mountEvidence(
    inertCiReads({ readStatus: () => Promise.resolve(status), readProof }),
    work,
  );
  const proof = page.getByRole("region", { name: "Proof" });
  await expect.element(showWait(until)).toBeVisible();

  setDocumentVisibility("hidden");
  await advanceToJustBefore(until.getTime());
  expect(readProof).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(readProof).toHaveBeenCalledTimes(1);
  setDocumentVisibility("visible");
  await expect
    .element(proof.getByRole("table", { name: "CI proof by declared entry" }))
    .toBeVisible();
  expect(readProof).toHaveBeenCalledTimes(2);
  expect(readProof.mock.calls[1]?.[1]).toEqual(judgedRun);
});

test("a Done comparison reads just its held endpoint proof when GitHub resumes", async () => {
  onRecoveryClock();
  const story = makeMe.aComparedStory.please();
  const baseline = story.answer.baseline;
  if (baseline.kind !== "build") throw new Error("Expected a baseline build.");
  const reads = ciReadsOf(story);
  const answer = reads.answers.proof;
  const { held, until } = githubHold("baseline proof", 60);
  const attemptedAt: number[] = [];
  reads.answers.proof = (subject) => {
    if (subject.runId === baseline.runId) {
      attemptedAt.push(Date.now());
      if (attemptedAt.length === 1) throw held;
    }
    return answer(subject);
  };
  await mountEvidence(reads.source, story.work, story.identity);
  await expect.element(showWait(until)).toBeVisible();
  const before = reads.asked.proofs.map(({ subject }) => subject.runId);

  await advanceToJustBefore(until.getTime());
  expect(attemptedAt).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  await expect.element(showWait(until)).not.toBeInTheDocument();
  await expect
    .element(page.getByRole("rowheader", { name: "dashboard/tests" }))
    .toBeVisible();
  expect(attemptedAt.slice(1)).toEqual([until.getTime()]);
  expect(reads.asked.proofs.map(({ subject }) => subject.runId)).toEqual([
    ...before,
    baseline.runId,
  ]);
  expect(reads.asked.comparisons).toHaveLength(1);
});
