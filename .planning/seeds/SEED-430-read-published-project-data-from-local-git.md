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
in [Intent and attribution](SEED-434-browse-published-intent-from-local-git.md#browse-published-intent-from-local-git)
and [CI inputs](SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git).
[Add Project](../../dashboard/server/projectAddition.ts) resolves the default branch
from origin's symbolic `HEAD` when configuring a project.

<a id="resume-cold-review-from-shared-check"></a>

### Resume cold Review from the shared check

**Identity:** SEED-430#resume-cold-review-from-shared-check
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/911-resume-cold-review-from-shared-check/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"662f5037344bc3255d112886a9b44579fc0ac38c9b992687410017dc8371b589","plan":"74b8a9e65ca3811b0cdf9b10f646f2d2ef442b21d0e79c8bc04ae70c1f49289f"}}
```
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#resume-cold-review-from-shared-check","dependencies":[{"supplier":{"identity":"SEED-430#move-remaining-review-opens-onto-shared-refresh","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh"},"implementation":"Taken, landing and published-session Review opens on the shared check: required-ref demands, the TrunkDemand reader (demandedTrunk, confirmedTrunkRead) and fresh launch admission","rationale":"Cold Review's initial sync joins the same shared check and replaces the pre-confirmation fallbacks those opens keep; starting before they land would rebuild or conflict with that unlanded structure.","condition":"SEED-430#move-remaining-review-opens-onto-shared-refresh has landed on origin/main: Taken, landing and published-session Review opens read the shared check's confirmed trunk through demandedTrunk/confirmedTrunkRead.","state":"satisfied","resolution":{"revision":"fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh","summary":"Plan 900 slices 1–6 (done, obligations settled) landed at e506c230c on origin/main: Taken opens read the shared check through demandedTrunk (storyReviewTakenPin.ts), landing opens through confirmedTrunkRead → openedConfirmedTrunk (storyReviewLanded.ts, storyReviewPublishedLanding.ts), and published-session opens through confirmedTrunkRead/lastConfirmedTrunk (publishedSessionSource.ts); a follow-up launch admits through a fresh confirmedTrunkRead. Proved by story-review-taken-shared-boundaries.spec.ts, story-review-published-landing.spec.ts and published-session-shared-check.spec.ts. Condition satisfied as written.\nCondition satisfied: SEED-430#move-remaining-review-opens-onto-shared-refresh has landed on origin/main: Taken, landing and published-session Review opens read the shared check's confirmed trunk through demandedTrunk/confirmedTrunkRead.\nAccepted integration: e506c230c7586b9f0e2e92a058fabbfe6b32cab2 on origin/refs/heads/main."}}]}
```

**Split from:** [Follow branch heads and remaining Review opens through the shared refresh](https://github.com/terryyin/open-dough/blob/fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh)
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
  progress and retry, and resume from the Board confirmation that check
  records: the confirmation's revision is the initial sync's verified
  revision, and Review keeps no separate trunk tracking record for it.
- While no confirmation is recorded, the shared check's transfer ends only
  after the never-synced inactivity window (50s) passes with no progress;
  otherwise it keeps the Board's read deadline (30s). Each waiter still
  leaves at its own wait while the check continues. An idle or failed cold
  transfer shows as initial sync failed with the existing retry, and a cold
  Done open's notice uses the 50-second wording.
- Every Review open (Done, Taken, landing and published-session) asks only
  the shared check. When the check fails and no confirmation is recorded, it
  reads the last Review sync locally with the failure notice, making no
  second remote request. A Done open after the initial-sync handoff asks the
  shared check and may reuse a recent result.
- Server shutdown stops the shared refresh: running checks abort and their
  Git transport closes before shutdown completes. Other callers of shared
  repository and fetch code, including project browse, otherwise retain
  their behavior.
- First correct the opens SEED-430#move-remaining-review-opens-onto-shared-refresh
  delivered (its retrospective, 2026-11-30): a Taken Review whose branch is
  covered only as a required ref reads its files; a Taken file read before
  any shared confirmation reads the last Review sync without a remote
  request; a follow-up launch whose fresh check times out admits from the
  last confirmation.
- A required branch that races or fails during a shared check fails only
  the demand that required it; the check still confirms trunk and watched
  branches for the Board. A watched story branch that moves during the
  check is named in the Review notice instead of the trunk.

Developer decisions (2026-11-30): resume from the Board confirmation, give
the shared refresh a shutdown, bound a cold check by progress, and remove
the legacy remote Review sync from every open; the required-branch
isolation and branch-naming notice were decided earlier the same day.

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
- Given a cold Review whose first transfer keeps progressing past 30s, the
  Board reader leaves at its wait, the initial sync keeps running after its
  initiating caller leaves, and the resumed open answers at the confirmed
  revision. One transfer reaches origin.
- Given a cold transfer that makes no progress for 50s, initial sync shows
  failed; Retry starts a new shared check.
- Given a cold direct Done open on an origin that stalls, the open reports
  "origin did not answer within 50 seconds" and no legacy fetch follows.
- Given a project with an earlier Review sync and no confirmation, an
  offline Taken or Done open reads that sync locally with the failure
  notice.
- Given a server shutting down during a cold transfer, shutdown completes
  after that Git transport has closed.
