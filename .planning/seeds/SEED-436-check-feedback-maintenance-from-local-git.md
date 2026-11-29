---
id: SEED-436
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-436 — Check the feedback maintenance watch list from local Git

<a id="check-feedback-maintenance-from-local-git"></a>

### Check the feedback maintenance watch list from local Git

**Identity:** SEED-436#check-feedback-maintenance-from-local-git
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-436#check-feedback-maintenance-from-local-git","dependencies":[{"supplier":{"identity":"SEED-430#read-published-project-data-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git"},"implementation":"Board-opening test fixtures that publish through real routed Git origins","rationale":"The Board's Git read can only be proved where the suites hold a real origin at the answered revision; switching it first would break every Board open in the suites.","condition":"SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.","state":"satisfied","resolution":{"revision":"1e2edf48ff3abdb521ad2bef8828b47dafa80eef","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git","summary":"Origin main accepted f05e15351e85617fab1bf8fa97b8f7f6c0eb7568. At the before-cleanup revision, plan 819 slices 1-4 are done: publishCommittedOrigin routes its origin through every dashboard HOME its fake GitHub serves and keeps the origin's main at the answered revision; publishes() without a revision commits a real origin that serving by name routes, with a republication replacing only its own earlier route; the default answer commits a real origin linked for the seeded projects; answer wrappers keep their origin. committed-origin-actions.spec.ts checks ls-remote under the dashboard HOME, and both full suites passed on each slice. Intent Coverage at 4baf31b4f found the republication path missing from maintained checks; plan 824 slice 6 owns that proof.\nCondition satisfied: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nCondition satisfied: SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nAccepted integration: f05e15351e85617fab1bf8fa97b8f7f6c0eb7568 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#follow-published-progress-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git"},"implementation":"The shared verified project refresh over trunk and watched branches","rationale":"The scheduled launch must consume an observation verified after its fresh demand. A separate watch-list refresh would reintroduce a competing freshness boundary.","condition":"SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.","state":"satisfied","resolution":{"revision":"00f50db1827d870ecd899ba2e3cde097f7c38300","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git","summary":"Plan 823 slices 8–10 and obligations G1–G2 verify that the Board checks trunk and the authorized watched heads in Git, validates that the objects are locally readable, and publishes those heads and time in one durable confirmation. The real HTTP and stream boundary verifies fresh demand receives the next eligible check within its own wait bound. The real-origin deletion and race cases verify unavailable or unverified heads preserve the prior confirmation.\nCondition satisfied: SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.\nAccepted integration: 57d07d1a23d4ddef7b903aaae3e5f090ace90b11 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#read-board-records-at-published-pins","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins"},"implementation":"Pinned Git reads of published records at the verified revision","rationale":"The scheduled launch must consume an observation verified after its fresh demand. A separate watch-list refresh would reintroduce a competing freshness boundary.","condition":"SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.","state":"satisfied","resolution":{"revision":"d87a0a87e63612378a454e378606cb00bd49dcbf","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins","summary":"Plan 887 slices 3 through 6 verify exact records at the displayed Review Git revision with no execution checkout and zero GitHub API calls for those records. Focused observations separate missing from unreadable data, retain admitted branch plans after rewrite and garbage collection, and reconcile verified publication from local history.\nCondition satisfied: SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.\nAccepted integration: c2082ac8ea045340ac4b2adac5bd0edbf15b969f on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#share-one-refresh-across-board-and-review","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review"},"implementation":"One bounded project refresh shared by the Board and the Review repository","rationale":"The scheduled launch must consume an observation verified after its fresh demand. A separate watch-list refresh would reintroduce a competing freshness boundary.","condition":"SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.","state":"satisfied","resolution":{"revision":"cbf6cd647560f2660b0ec1b185e69f2174d637de","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review","summary":"Plan 888 slices 1–6 (all done, obligations settled) delivered at accepted integration cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/main: localBoundaries() creates one ProjectRefresh per server mount and passes the same instance to the authenticated read (Board) and launch/Review boundaries; confirmOriginTrunk (originTrunkConfirmation.ts) confirms trunk and watched branches into the Review repository behind one shared check with fresh demand and a bounded wait (SharedVerifiedOriginTrunk); Done Review opens read that confirmed trunk (storyReviewConfirmedTrunk.ts), proved by story-review-shared-board-trunk.spec.ts (one advertisement and one fetch for a Board read and a Done open on one refresh). A fresh demand on the shared check yields a trunk observation verified after that demand, and a failed check supplies no new confirmation, which is the boundary the scheduled launch needs.\nCondition satisfied: SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.\nAccepted integration: cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/906-check-feedback-maintenance-from-local-git/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ad66e896e19e4e5cf25d060dcd998e5f0600c35f8026c3e19f94e81218a133f1","plan":"af4e59b5b9d207cf39177fd0d5ac72925676d09eac2216b9cc27770de139832e"}}
```

**Goal.** A maintainer who has enabled scheduled feedback maintenance gets
automatic launch decisions from the watch list at a freshly confirmed trunk
revision on the server's shared Git refresh, without separate GitHub ref or
contents requests, completing the scheduled-maintenance read on the common
verified local Git observation.

**Scope.**

- Have the authorized maintenance check (`publishedReview`) demand a fresh
  trunk confirmation (`fresh: true`) through the server's shared
  `ProjectRefresh` (`SharedVerifiedOriginTrunk`) and read
  `docs/maintainer/near-term-watch-list.md` from that confirmed revision's
  local Git tree (`PinnedTexts.reader`, `GIT_NO_LAZY_FETCH`), remembering its
  text per revision.
- Share an eligible origin check with concurrent Board or Review demand when
  that check begins after the fresh demand; an already-settled reuse window or
  an earlier in-flight check does not satisfy the maintenance check, and
  stopping maintenance ends only its own wait.
- Make zero GitHub `ref` or `content` API calls for the watch list, and retire
  the REST ref and watch-list helpers (`resolveRevisionViaGh`,
  `PinnedTexts.namedRevisionText`) left with no production caller.
- Preserve the read wait bound (`readWaitLimitMs`), check interval
  (`DOUGH_MAINTENANCE_CHECK_MS`), production-only check, enabled setting,
  open-session gate, `dueDecision` and `launchRetentionDays` stale-due rules,
  single-launch admission, and `FeedbackMaintenanceState` row and settings
  reporting.
- Required restriction (launch safety): a failed, timed-out,
  credential-refused, missing-trunk, unreadable-backlog, rejected, or
  unrecorded fresh trunk check, or an unreadable or non-textual local
  watch-list blob, returns `unread` and supplies no launch authority — even
  when the Dashboard already holds a warm confirmed revision, local Git
  objects, or remembered watch-list text from earlier. An absent watch-list
  file at the confirmed revision returns `absent` and supplies no launch
  authority.
- Scope limits: Intent reads (`SEED-434`), CI Git inputs (`SEED-435`), and
  remaining Review opens (`SEED-430#move-remaining-review-opens-onto-shared-refresh`)
  remain in their own stories; keep the North Star topic until those readers
  complete.

**Key examples.**

- Given feedback maintenance is enabled in production with no maintenance
  session open, even within the Board's settled reuse window, when a commit
  with a reached due date in `docs/maintainer/near-term-watch-list.md` is
  published on `origin/main` and the maintenance check runs, it starts a fresh
  Git trunk check, reads the watch list from that confirmed local tree with
  zero GitHub `ref` or `content` requests, and admits one `Feedback maintenance`
  launch for that due date. Later checks at the unchanged trunk confirm
  `origin/main` without re-fetching or re-launching; publishing a future due
  date confirms the new revision and clears the due state.
- Given a maintenance check demands a fresh trunk check while a Board or
  Review open arrives for the same project (or while an earlier check is
  already running), an earlier check begun before the demand does not answer
  it, concurrent callers share the next eligible check's single Git probe and
  fetch, and closing the maintenance check ends its wait without cancelling
  another caller's check.
- Given a warm Dashboard that already confirmed a revision whose watch list is
  due (in `boardConfirmation`, local Git objects, and `PinnedTexts`), when
  `origin` becomes unreachable, times out, refuses credentials, fails
  verification, or cannot record the new confirmation (`unrecorded`), the
  maintenance check returns `unread`, leaves the launch unadmitted, and
  preserves the Board's prior recorded confirmation.
- Given `origin/main` is freshly confirmed at a revision where
  `docs/maintainer/near-term-watch-list.md` is missing, has an invalid or
  missing `dough-feedback-review` block, or has an unreadable local blob, the
  maintenance check classifies the review as `absent`, `invalid`, or `unread`
  respectively and admits no launch.

**Source.** Split from [SEED-430](SEED-430-read-published-project-data-from-local-git.md).
Begin with [scheduled maintenance](../../dashboard/server/feedbackMaintenanceCheck.ts)
and [published watch-list review](../../dashboard/server/feedbackMaintenanceReview.ts).
