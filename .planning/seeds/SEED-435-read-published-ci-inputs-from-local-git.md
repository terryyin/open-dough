---
id: SEED-435
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-435 — Read published Git inputs to CI from local Git

<a id="tighten-published-ci-input-proof-and-seams"></a>

### Tighten published CI input proof and seams

**Identity:** SEED-435#tighten-published-ci-input-proof-and-seams
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/924-tighten-published-ci-input-proof-and-seams/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"92f81625e3990c679fa6c0ff9f930d419f6f53140f1f7166d2772a8f292d193f","plan":"ac7b3bb3135ed738407dcba050d33bffd9a7860fa580e8d611c21a4b90ed231f"}}
```

**Goal.** Maintainers changing how CI and Review read published Git can trust
that a regression in launch freshness or first-parent judgment fails a test.
They also get one rule for a Taken story's claim and branch tip, so Review
and CI comparison cannot drift apart again. Developers then see the same
answer in Review as in CI comparison when the branch could not be verified.

**Scope.** Bounded retrospective correction of
[Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git)
(commits `514e91cc6..f2f064956`). Add a launch-base freshness proof that can
fail and a first-parent proof, both in Vitest. Remove the E2E cases those
proofs replace. Make Review and comparison share one Taken claim-and-tip
resolution. Collapse the comparison source's endpoint reads into one read
that names its phase. Require the shared refresh below `AgentLaunches`.
Remove dead residue and one duplicated retained-order case. Product promises
stay as they are.

**Plan:** [924 Tighten published CI input proof and seams](../slice-plans/924-tighten-published-ci-input-proof-and-seams/PLAN.md)

<a id="hold-automatic-start-on-unverified-git"></a>

### Hold an automatic start when the published head cannot be verified

**Identity:** SEED-435#hold-automatic-start-on-unverified-git
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/931-hold-automatic-start-on-unverified-git/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"1f601fa366421845c5aac2880de82876e22b402ebec9c5b91513790e1355a691","plan":"f99d7c42464e71992d29b91e632971422a5f89822a14d830d1d4fec1e93d1bff"}}
```

**Goal.** A developer who lets the Dashboard start the next queued story
after a landed report never gets a story started on a trunk whose published
head nobody verified. Today the automatic start confirms any unread base
judgment itself and starts, including when origin cannot be reached
(`dashboard/backend-tests/launches/automatic-start.spec.ts`, "an unread
build starts").

**Scope.** The automatic start holds when the fresh shared check of
published Git answers no verified head for the trunk: origin unreachable,
or a check that failed, was reused or was unrecorded. The hold reads like
the other automatic-start holds: its own reason, a detail naming the
trunk branch whose published head could not be verified, one Messages
entry and one notification. Nothing is accepted, so no native session and
no Taken claim follow. Every other base judgment keeps its current
automatic rule: pass starts; a failed build, or a running build after a
failed one, holds; any other running build or a CI read that could not be
judged at a verified head starts, confirming that judgment. The manual
start, its confirmation flow, and the Messages inbox are unchanged.

**Key examples.**

- Origin cannot be reached when a report naming a queued story lands. The
  start is held with a reason saying the published head is unverified and
  a detail naming `main`. One Messages entry and one notification appear;
  no execution is accepted and the story stays queued.
- The Git check verifies the trunk, but the CI provider cannot be read.
  The start proceeds, confirming that unread judgment at the verified
  revision, as today.
- After origin recovers, the developer opens the held story from its
  message and starts it manually. The manual start judges fresh Git again
  and asks or starts under its own rules.

**Source.** Product advice from the execution of
[Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git),
accepted by the developer on 2026-12-01.

<a id="resolve-ci-follow-ups-and-landed-collection-at-verified-trunk"></a>

### Resolve CI follow-ups and Landed collection at the verified trunk

**Identity:** SEED-435#resolve-ci-follow-ups-and-landed-collection-at-verified-trunk
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/930-resolve-ci-follow-ups-and-landed-collection-at-verified-trunk/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"e311474838221c255a513ca757b96be8125d33e8743b5a6beef7f7b28c5d7bdb","plan":"2af881a0bbb6cfeef802d1e6c86feb937d047707b78c2e746c4c475d7472e76f"}}
```

**Goal.** A developer reading a landing's CI can reconcile the completed
follow-up with the published Done landing and see the same later build in
Landed history and Intent comparison when both judge the same verified trunk
with the same CI evidence.

**Scope.** Completed follow-up cards and detail resolve the published Done
endpoints in Review at the trunk verified by the server's shared project
refresh. A Landed collection pass uses that same refresh to pin the trunk
for new judgments and reads their published Git inputs in Review. An
unverified trunk makes a follow-up read with eligible evidence retryable and
a new Landed judgment pending for a read. CI providers, their settings and
requests, repeat admission, the collection schedule, and retained history
keep their existing rules. At wrap-up, retire "Share one refresh for
published Dashboard Git reads" if its remaining readers have adopted the
shared boundary and no active work still needs the topic.

**Key examples.**

- A cancelled landing is followed by a completed trunk build on origin. The
  execution checkout's tracking ref still points to the landing. Collection
  and Intent comparison at the newer verified trunk select the same later
  revision and run attempt.
- The execution checkout goes away. Opening the follow-up list and detail
  still shows the saved evidence for the exact published Done landing,
  including when another retained entry names the same story at a different
  revision.
- A check cannot verify origin although old Git objects remain readable.
  The follow-up read is retryable and keeps the last confirmed cards on
  screen. An unresolved landing waits for a read and is judged again once
  verification recovers.

**Source.** Product advice from the same execution as
[Hold an automatic start when the published head cannot be verified](#hold-automatic-start-on-unverified-git),
accepted by the developer on 2026-12-01.
