---
id: SEED-430
status: active
planted: 2026-11-24
planted_during: Developer decision to extend shared Git refresh to published Dashboard reads
trigger_when: selected from the product backlog after the Review repository is in use
scope: five stories
---

# SEED-430 — Read the published Board and Review from local Git

**Architecture.** Extend the existing Review repository and bounded Git
transport, including the landed
[read-only Review file correction](https://github.com/terryyin/open-dough/blob/82fa2ac11bda12ca2af0f9575087a79bdf3b98ec/.planning/seeds/SEED-428-read-reviews-from-the-review-repository.md#read-review-files-without-fetching).
Apply [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
and [ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md).
The [Architectural North Star](../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
sets the common observation boundary. Stage fetched objects, verify the
required pins, and publish the resulting observation and confirmation time
together. A trunk success cannot confirm a branch whose check failed. Reuse
the existing observation timing, SSE and HTTP fallback. Keep observation
start time for launch reconciliation distinct from the displayed
confirmation time.

**Transport evidence.** Under `LC_ALL=C`, the Review transport's `ls-remote`
exits 128 for every failure, and its stderr separates explicit refusal
(HTTP 401 "could not read Username", 403 "returned error: 403") from
unavailability (connection failure, 503, caller deadline). After a successful
probe, `ls-remote --exit-code` exits 2 for an absent branch. GitHub's
"Repository not found" is a refusal for a configured project, never confirmed
absence. An observation is reusable only for the same project, origin URL,
and machine gh credential.

**Follow-up stories.** The rest of the published read inventory is tracked
in [Intent and attribution](SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git),
[CI inputs](SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git),
and [scheduled feedback maintenance](SEED-436-check-feedback-maintenance-from-local-git.md#check-feedback-maintenance-from-local-git).
[Add Project](../../dashboard/server/projectAddition.ts) resolves the default branch
from origin's symbolic `HEAD` when configuring a project.

<a id="read-board-records-at-published-pins"></a>

### Read Board records at their published pins

**Identity:** SEED-430#read-board-records-at-published-pins
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#read-board-records-at-published-pins","dependencies":[{"supplier":{"identity":"SEED-430#follow-published-progress-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git"},"implementation":"Verified trunk and watched-branch observation through the shared check and its confirmation record","rationale":"Branch details are admitted only from a verified branch observation; pins cannot be admitted or retained before the check verifies branch heads.","condition":"SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.","state":"satisfied","resolution":{"revision":"00f50db1827d870ecd899ba2e3cde097f7c38300","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git","summary":"Plan 823 slices 8–10 and obligations G1–G2 verify that the Board checks trunk and the authorized watched heads in Git, validates that the objects are locally readable, and publishes those heads and time in one durable confirmation. The real HTTP and stream boundary verifies fresh demand receives the next eligible check within its own wait bound. The real-origin deletion and race cases verify unavailable or unverified heads preserve the prior confirmation.\nCondition satisfied: SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.\nAccepted integration: 57d07d1a23d4ddef7b903aaae3e5f090ace90b11 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/887-read-board-records-at-published-pins/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"6ef56ec1cf113f97706cae45fa2d3fc2d4933219ac9b59c16a23db8518a970b4","plan":"1e9f0cbb7dd5b024e92ee465ceae08d0d0f89de0b2fb40b08ed90965ee4d8b1c"}}
```

**Goal.** A developer can open the Board's published records with the
execution checkout absent or behind, read locally at the revision the Board
shows, without GitHub API calls for those records.

**Scope.** Read reachable stories, plans, requests, documents, and the
agent profiles listed beside the backlog, the Done catalog and bodies,
published session records, and the pinned Done record used for follow-up
admission, at the verified pin, from the objects the Board's check already
holds locally. Check accepted-publication containment at the shown revision
and reconcile a local launch only from verified containment. Preserve the
distinction between absence and an unreadable record, and between
publication and machine-local launch or session evidence. A detail already
admitted at a revision keeps its pin for its existing lifetime through
branch deletion or rewrite. Admission follows the configured source and the
existing revision, branch, and path rules; mere object presence confers no
admission. Retire superseded REST reads and caching only when they lose
their last caller.

**Scope limits.** Path commit times, profile addition and attribution, Intent
reads, and avatars stay with
[Intent and attribution](SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git);
their GitHub readers and the unchanged-record comparison they use remain
until that story moves them. The Board's own verified check keeps its
remote Git operations; this story adds none.

**Key examples.**

- Given a confirmed Board with an absent execution checkout, open a story,
  branch plan, agent profile, Done record, and published session. Each reads
  the admitted pin with zero remote Git operations and zero GitHub API
  calls; a listed path missing at the pin answers missing, and a corrupt or
  unreadable object answers a failure, never missing.
- Given an opened branch plan, its branch is rewritten on origin and the
  Board refreshes. Reopening the detail during its read lifetime returns
  the original revision; a different revision merely present locally is
  refused.
- Given a launch whose accepted publication is the shown revision or one of
  its ancestors, the Board reconciles the launch with zero provider
  comparison calls. A behind or divergent publication, or an accepted commit
  absent from the shown revision's local history, is not contained and
  leaves the launch unreconciled.

<a id="share-one-refresh-across-board-and-review"></a>

### Share one project refresh across Board and Review

**Identity:** SEED-430#share-one-refresh-across-board-and-review
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#share-one-refresh-across-board-and-review","dependencies":[{"supplier":{"identity":"SEED-430#follow-published-progress-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git"},"implementation":"Verified trunk and watched-branch observation through the shared check and its confirmation record","rationale":"Review can share only a check that already covers watched branches and fresh demand; sharing before that would join Review to a trunk-only check.","condition":"SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.","state":"satisfied","resolution":{"revision":"00f50db1827d870ecd899ba2e3cde097f7c38300","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git","summary":"Plan 823 slices 8–10 and obligations G1–G2 verify that the Board checks trunk and the authorized watched heads in Git, validates that the objects are locally readable, and publishes those heads and time in one durable confirmation. The real HTTP and stream boundary verifies fresh demand receives the next eligible check within its own wait bound. The real-origin deletion and race cases verify unavailable or unverified heads preserve the prior confirmation.\nCondition satisfied: SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.\nAccepted integration: 57d07d1a23d4ddef7b903aaae3e5f090ace90b11 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/888-share-one-refresh-across-board-and-review/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"abed5fa488b7119a04b93a6333500ef5525db9eaafac65e0db83e1eb228a1f20","plan":"8f3a0fa25b0af0c38265f96122309c3dabb4a3352d5f3882ca5da47d9f1fb787"}}
```

**Split into:** [Follow branch heads and remaining Review opens through the shared refresh](#move-remaining-review-opens-onto-shared-refresh)
after the fifth slice on 2026-11-29, at the developer's choice. This story
keeps the delivered outcome.

**Goal.** A developer watching a project on the Board can open a Done
story's Review and see a comparison based on the same verified trunk the
Board shows. Concurrent Board and Done Review demand shares one check of
origin.

**Scope.**

- Share the check across Board open, manual Refresh, live observation
  (including the HTTP fallback), and Done Review opens that need trunk.
  Match the configured project, origin, credential context and freshness,
  within each caller's wait bound. A departing caller leaves other waiters
  able to receive their answer.
- A failed or unverified check leaves the last readable confirmation and
  time available for the existing Board recovery and Review notice. Before
  any shared confirmation, an earlier Review sync stays readable. Keep Done
  comparison selection and exact-file admission. Opening a file in an
  admitted comparison uses local Git.
- Bound the remote transport for Review and the named-target fetch it
  shares with CI. An aborted or stalled operation ends its Git helpers
  before releasing the repository for the next sync.
- Required refs, Taken Review on shared branch heads, landing and published
  session Review, cold initial sync joining the shared check, and the
  mounted-server proof that Board and Review routes share one check move to
  [the remainder story](#move-remaining-review-opens-onto-shared-refresh).
  The Board record cutover, expanded Intent and CI reads, and scheduled
  feedback reads have their own stories. Existing callers of shared
  repository and fetch code retain their behavior.

**Key examples.**

- Given a Board read and a Done Review open sharing the server's project
  refresh while origin trunk has advanced, one advertisement and one fetch
  serve both, and the Review shows the completion at the confirmed trunk.
  Its file switches make no remote request.
- Given a successful confirmation followed by an unreachable origin, the
  Board and Done Review retain the former readable state and confirmation
  time with their existing recovery or sync notice. Cold Review without
  usable evidence explains unavailability.
- Given a stalled quiet fetch with no remaining waiter, abort ends its
  transport helpers and a subsequent sync can complete.

<a id="move-remaining-review-opens-onto-shared-refresh"></a>

### Follow branch heads and remaining Review opens through the shared refresh

**Identity:** SEED-430#move-remaining-review-opens-onto-shared-refresh
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#move-remaining-review-opens-onto-shared-refresh","dependencies":[{"supplier":{"identity":"SEED-430#share-one-refresh-across-board-and-review","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review"},"implementation":"The server's one project refresh, the confirmed-trunk snapshot split from the Board projection, bounded Review transports and Done Review on the confirmed trunk","rationale":"The remaining Review opens and required refs extend the same project refresh and confirmed snapshot; starting before they land would rebuild or conflict with that unlanded structure.","condition":"SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: each server mount owns one project refresh that its Board and Done Review opens share, with the confirmed trunk available through confirmOriginTrunk.","state":"waiting"}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"planned","plan":"../slice-plans/900-move-remaining-review-opens-onto-shared-refresh/PLAN.md"}
```

**Split from:** [Share one project refresh across Board and Review](#share-one-refresh-across-board-and-review)
after its fifth slice on 2026-11-29. That story delivered bounded Review
transports, one project refresh per server, and Done Review on the Board's
confirmed trunk.

**Goal.** A developer watching a Taken story, a landing, a published
session or a cold project on the Board can open its Review and see a
comparison based on the same verified publication the Board shows.
Concurrent Board and Review demand shares one check of origin when that
check covers both.

**Scope.**

- Match required refs as well as the configured project, origin, credential
  context and freshness. A demand the current check cannot answer, including
  an authorized branch outside the running check, can share the next
  eligible check within its original wait bound, without widening what the
  Board watches or exposes.
- Open Taken Review, recorded and captured landings, and published session
  comparisons on the confirmed trunk and covered branch heads, using one
  observed pin throughout each open. Keep their admission and refusal
  rules. Opening a file in an admitted comparison uses local Git.
- Let cold Review's initial sync start or join the shared check, keep its
  progress and retry, and answer the corresponding resumed open from its
  verified revision.
- Prove that the server's Board routes and Review routes share one check
  over HTTP, and bound the remote transport of the Taken live-tip fetch.
- Correct the delivered Done Review: list its recorded landing choices at
  the confirmed trunk, word a failed shared check's Review notice like the
  existing notices, and give a cold direct open its existing window without
  a second remote attempt.
- The Board record cutover, expanded Intent and CI reads, and scheduled
  feedback reads have their own stories. Existing callers of shared
  repository and fetch code retain their behavior.

**Key examples.**

- Given two Board tabs watching a Taken story and a Review open while its
  published branch advances with trunk fixed, the tabs and Review use the
  same verified branch head. One advertisement covers the already watched
  refs, with a transfer for changed or missing objects. Review's file
  switches make no remote request.
- Given an in-flight check that began too early for a fresh demand or does
  not cover an authorized required ref, the demand waits for an eligible
  check on its original clock. A caller leaving early does not interrupt
  another caller's eligible check.
- Given a branch that moves during fetch, the Board and Review retain the
  former readable state and confirmation time, with their existing recovery
  or sync notice.
- Given a cold Review, an initial sync can keep running while history is
  arriving. Its verified revision can answer the corresponding resumed
  open.
