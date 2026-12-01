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
and [CI inputs](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git).
[Add Project](../../dashboard/server/projectAddition.ts) resolves the default branch
from origin's symbolic `HEAD` when configuring a project.

<a id="run-cold-initial-sync-on-shared-check"></a>

### Resume cold Review from the shared initial sync

**Identity:** SEED-430#run-cold-initial-sync-on-shared-check
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-430#run-cold-initial-sync-on-shared-check","dependencies":[{"supplier":{"identity":"SEED-430#resume-cold-review-from-shared-check","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check"},"implementation":"The bounded shared check every Review open asks: shutdown close, the progress-bounded cold check, the removed legacy Review sync and the required-branch isolation (plan 911 slices 1–8)","rationale":"Initial sync is rebuilt on that shared check and its cold progress bound; starting before they land would rebuild or conflict with that unlanded structure, as the slice 9 attempt against it showed.","condition":"SEED-430#resume-cold-review-from-shared-check has landed on origin/main: Review opens ask only the shared check, which closes at shutdown and bounds a cold check by Git progress.","state":"satisfied","resolution":{"revision":"2d2d5612b15c56cc2a177e9c41741921e705adbc","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check","summary":"Plan 911 slices 1–8 (done, obligations settled) landed at 4635da0a1 on origin/main: Review opens ask only the shared check (chosenTrunk in storyReviewConfirmedTrunk.ts; reviewRepositoryRead removed), SharedVerifiedOriginTrunk.close() aborts and awaits running checks through the dough-project-refresh boundary, and a cold check is bounded by Git progress (whileGitProgresses, 50s). Proved by story-review-shared-board-trunk.spec.ts, authenticated-read-shutdown.spec.ts and shared-origin-trunk-cold-progress.spec.ts. Condition satisfied as written.\nCondition satisfied: SEED-430#resume-cold-review-from-shared-check has landed on origin/main: Review opens ask only the shared check, which closes at shutdown and bounds a cold check by Git progress.\nAccepted integration: 4635da0a1e96cf203c942c0d1227ff99555510ba on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/916-resume-cold-review-from-shared-initial-sync/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"46536f2e853e580b72b8238091b281f54d64292358de59468b0cb4d8f66e2742","plan":"27c85ebdc1a596c36e78e8807a4e0f93550800969b833bcf43f8c5c838b6fe39"}}
```

**Split from:** [Keep every Review open on one bounded shared check](https://github.com/terryyin/open-dough/blob/2d2d5612b15c56cc2a177e9c41741921e705adbc/.planning/seeds/SEED-430-read-published-project-data-from-local-git.md#resume-cold-review-from-shared-check)
(SEED-430#resume-cold-review-from-shared-check) after its eighth delivered
slice on 2026-11-30, at the slice limit. It owns that plan's former slices 9
and 10, obligation G2, and the refusal-line correction decided at the split.

**Goal.** A developer opening Review on a project the Dashboard has never
synced sees its initial sync share the Board's origin check, keep its
progress and retry, and resume from that check's confirmation, with no
second remote attempt, and an origin refusal shown in Git's own words.

**Scope.**

- Let cold Review's initial sync start or join the shared check, keep its
  progress and retry, and resume from the Board confirmation that check
  records: the confirmation's revision is the initial sync's verified
  revision, and Review keeps no separate trunk tracking record for it. The
  initial sync's own fetch is removed.
- An idle or failed cold transfer shows as initial sync failed with the
  existing retry, which starts a new shared check. A Review is cold only
  while no Board confirmation is recorded.
- A Done open after the initial-sync handoff asks the shared check and may
  reuse a recent result.
- An origin refusal reaching Review or initial sync shows Git's first error
  line (for example "fatal: Could not read from remote repository."), as
  Review showed before the shared check; other failures keep the shared
  check's wording. A refusal here is any failure Git itself reports for the
  transport (exit 128, which today reaches Review only as "origin's main
  could not be verified"); an idle or deadline stop keeps the shared check's
  wording. The Board keeps its own presentation of the same outcome.

**Scope limits.** One shared helper for the in-flight work each module
settles at close (five copies today, including `ReviewInitialSync`) is not
this story's: the rewrite changes only `ReviewInitialSync`'s copy, and
post-change refactoring decides whether its new form joins the others.

Developer decisions (2026-11-30): resume from the Board confirmation; a
project whose Board has confirmed is not cold for Review, so the browser
journey for a cold failed initial sync makes origin unreachable before any
confirmation, or is retired in favour of backend proof when no such journey
exists; restore Git's refusal line.

**Key examples.**

- Given a cold Review whose first transfer keeps progressing past 30s, the
  Board reader leaves at its wait, the initial sync keeps running after its
  initiating caller leaves, and the resumed open answers at the confirmed
  revision. One transfer reaches origin.
- Given a cold transfer that makes no progress for 50s, initial sync shows
  failed; Retry starts a new shared check.
- Given an origin that refuses the cold check, initial sync and Review show
  Git's own refusal line.
- Given a Done open just after initial sync is ready, it asks the shared
  check and may answer from its recent result.
