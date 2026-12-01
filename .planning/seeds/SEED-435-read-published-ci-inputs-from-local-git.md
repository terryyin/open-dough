---
id: SEED-435
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-435 — Read published Git inputs to CI from local Git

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
[Hold an automatic start when the published head cannot be verified](https://github.com/terryyin/open-dough/blob/72ebf39327334994125d86fc6e95d1ba5c85f09a/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#hold-automatic-start-on-unverified-git),
accepted by the developer on 2026-12-01.
