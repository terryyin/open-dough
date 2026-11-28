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

**Goal.** A developer watching a project on the Board can open Review and
see a comparison based on the same verified publication. Concurrent Board
and Review demand shares one check of origin when that check covers both.

**Scope.**

- Share the check across Board open, manual Refresh, live observation
  (including the HTTP fallback), and Review opens that need to sync. Match
  the configured project, origin, credential context, required refs and
  freshness. A demand the current check cannot answer can share the next
  eligible check within its original wait bound. A departing caller leaves
  other waiters able to receive their answer.
- Publish verified trunk, covered branch heads or confirmed absences, and
  confirmation time together. A failed or unverified required check leaves
  the last readable confirmation and time available for the existing
  Board recovery and Review notice. Keep Review's comparison selection,
  initial sync progress and retry, and published comparison, session and
  exact-file admission. Opening a file in an admitted comparison uses
  local Git.
- Bound the remote transport for Review and the named-target fetch it
  shares with CI. An aborted or stalled operation ends its Git helpers
  before releasing the repository for the next sync.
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
- Given a successful confirmation followed by an unreachable origin or a
  branch that moves during fetch, the Board and Review retain the former
  readable state and confirmation time, with their existing recovery or sync
  notice. Cold Review without usable evidence explains unavailability.
- Given a cold Review, an initial sync can keep running while history is
  arriving. Its verified revision can answer the corresponding resumed
  open. Given a stalled quiet fetch with no remaining waiter, abort ends
  its transport helpers and a subsequent sync can complete.
