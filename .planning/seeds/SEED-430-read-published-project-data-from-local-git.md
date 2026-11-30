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

<a id="move-remaining-review-opens-onto-shared-refresh"></a>

### Follow branch heads and remaining Review opens through the shared refresh

**Identity:** SEED-430#move-remaining-review-opens-onto-shared-refresh
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#move-remaining-review-opens-onto-shared-refresh","dependencies":[{"supplier":{"identity":"SEED-430#share-one-refresh-across-board-and-review","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review"},"implementation":"The server's one project refresh, the confirmed-trunk snapshot split from the Board projection, bounded Review transports and Done Review on the confirmed trunk","rationale":"The remaining Review opens and required refs extend the same project refresh and confirmed snapshot; starting before they land would rebuild or conflict with that unlanded structure.","condition":"SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: each server mount owns one project refresh that its Board and Done Review opens share, with the confirmed trunk available through confirmOriginTrunk.","state":"satisfied","resolution":{"revision":"cbf6cd647560f2660b0ec1b185e69f2174d637de","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review","summary":"Plan 888 slices 1–6 (all done, obligations settled) delivered at accepted integration cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/main: localBoundaries() creates one ProjectRefresh per server mount and passes the same instance to the authenticated read (Board) and launch/Review boundaries; confirmOriginTrunk (originTrunkConfirmation.ts) confirms trunk and watched branches into the Review repository behind one shared check with fresh demand and a bounded wait (SharedVerifiedOriginTrunk); Done Review opens read that confirmed trunk (storyReviewConfirmedTrunk.ts), proved by story-review-shared-board-trunk.spec.ts (one advertisement and one fetch for a Board read and a Done open on one refresh). Condition satisfied as written: each server mount owns one project refresh shared by its Board and Done Review opens, with the confirmed trunk available through confirmOriginTrunk.\nCondition satisfied: SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: each server mount owns one project refresh that its Board and Done Review opens share, with the confirmed trunk available through confirmOriginTrunk.\nAccepted integration: cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/900-move-remaining-review-opens-onto-shared-refresh/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"22c42d3ea5986ebd5368064e782c7aca8b90272cb141fab4a5194619011c573e","plan":"6888740af8bb5b2887c56013380fefbf6f338ca54b852eff5d295dea64fe942c"}}
```

**Split from:** [Share one project refresh across Board and Review](https://github.com/terryyin/open-dough/blob/cbf6cd647560f2660b0ec1b185e69f2174d637de/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review)
after its fifth slice on 2026-11-29. That story delivered bounded Review
transports, one project refresh per server, and Done Review on the Board's
confirmed trunk.

**Goal.** A developer watching a Taken story, a landing or a published
session on the Board can open its Review and see a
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
- Prove that the server's Board routes and Review routes share one check
  over HTTP, and bound the remote transport of the Taken live-tip fetch.
- Correct the delivered Done Review: word a failed shared check's Review
  notice like the existing notices.
- Cold Review moved to [Resume cold Review from the shared check](#resume-cold-review-from-shared-check)
  on 2026-11-30, after this story's sixth slice.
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
- Given a recorded confirmation, a timed-out, refused, or unverified shared
  check leaves the last confirmed comparison in place. Its notice uses the
  existing Review sync wording, without `gh` or an internal category name.

<a id="resume-cold-review-from-shared-check"></a>

### Resume cold Review from the shared check

**Identity:** SEED-430#resume-cold-review-from-shared-check
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"planned","plan":"../slice-plans/911-resume-cold-review-from-shared-check/PLAN.md"}
```
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#resume-cold-review-from-shared-check","dependencies":[{"supplier":{"identity":"SEED-430#move-remaining-review-opens-onto-shared-refresh","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh"},"implementation":"Taken, landing and published-session Review opens on the shared check: required-ref demands, the TrunkDemand reader (demandedTrunk, confirmedTrunkRead) and fresh launch admission","rationale":"Cold Review's initial sync joins the same shared check and replaces the pre-confirmation fallbacks those opens keep; starting before they land would rebuild or conflict with that unlanded structure.","condition":"SEED-430#move-remaining-review-opens-onto-shared-refresh has landed on origin/main: Taken, landing and published-session Review opens read the shared check's confirmed trunk through demandedTrunk/confirmedTrunkRead.","state":"waiting"}]}
```

**Split from:** [Follow branch heads and remaining Review opens through the shared refresh](#move-remaining-review-opens-onto-shared-refresh)
(SEED-430#move-remaining-review-opens-onto-shared-refresh) after its sixth
slice on 2026-11-30. That story put Taken, landing and published-session
Review opens on the shared check's confirmed trunk and covered branch
heads; this story owns its former slice 7 and obligation G2.

**Goal.** A developer opening Review on a project the Dashboard has never
synced sees its initial sync share the Board's origin check, keep its
progress and retry, and resume from that check's verified revision, with
no second remote attempt once the check has reached origin.

**Scope.**

- Let cold Review's initial sync start or join the shared check, keep its
  progress and retry, and answer the corresponding resumed open from its
  verified revision. Shutdown still stops the owned transport.
- Give a cold direct Done open its existing never-synced window on that
  check without a second remote attempt after the check has reached origin.
- A Done open after the initial-sync handoff asks the shared check and may
  reuse a recent result.
- Existing callers of shared repository and fetch code, including project
  browse, retain their behavior.
- First correct the opens SEED-430#move-remaining-review-opens-onto-shared-refresh
  delivered (its retrospective, 2026-11-30): a Taken Review whose branch is
  covered only as a required ref reads its files; a Taken file read before
  any shared confirmation reads the last Review sync without a remote
  request; a follow-up launch whose fresh check times out admits from the
  last confirmation.
- A required branch that races or fails during a shared check fails only
  the demand that required it; the check still confirms trunk and watched
  branches for the Board. A watched story branch that moves during the
  check is named in the Review notice instead of the trunk (developer
  decisions, 2026-11-30).

**Key examples.**

- Given a Taken story whose profile the Board does not watch, its Review
  opens on the shared check's required head and a file read in it makes no
  remote request.
- Given a Board read sharing a check with a Taken Review whose unwatched
  branch moves during the transfer, the Board confirms trunk and its watched
  branches and only that Review keeps its former state with a notice.
- Given a watched story branch that moves during the check, the Review
  notice names that branch, not origin's trunk.
- Given an origin that hangs while a follow-up launch asks the shared check,
  the launch admits a published-session file from the last confirmation
  instead of refusing it as unpublished.
- Given a cold Review, an initial sync can keep running while history is
  arriving, even after its initiating caller and a Board reader leave. Its
  verified revision answers the corresponding resumed open.
- A cold direct Done open keeps its existing never-synced window on the
  shared check and does not start a second remote attempt after the check
  has reached origin.

**Open decisions.** Execution stopped before editing on these premises
(observed at `0bfdf19c6`):

1. The shared check fetches only into `refs/open-dough/board/*` and writes
   the Board confirmation; initial sync's resume reads
   `refs/remotes/origin/<ref>` and the Review sync record. Resume from the
   Board confirmation?
2. `ProjectRefresh` has no shutdown, and a waiter's signal only ends its
   wait. Should the shared refresh gain a shutdown, reaching every server
   user including project browse?
3. The shared check has no progress bound, so an idle transfer shows only at
   its 30s deadline. Does an idle shared attempt report failure, or continue
   through the owned progress-bounded fetch?
4. The check's deadline (30s) is fixed by its starter; the never-synced
   window is 50s. A per-check deadline from the longest waiting demand, or
   a 30s check reporting the 50s wording? What counts as "reached origin"
   for an unanswered or departed demand?
5. Taken, landing and published-session opens keep a legacy remote sync
   before any shared confirmation exists. Which of them stop that fallback
   with this story?
