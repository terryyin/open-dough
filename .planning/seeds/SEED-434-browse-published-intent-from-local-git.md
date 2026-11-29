---
id: SEED-434
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-434 — Browse published Intent and attribution from local Git

<a id="browse-published-intent-from-local-git"></a>

### Browse published Intent and attribution from local Git

**Identity:** SEED-434#browse-published-intent-from-local-git
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-434#browse-published-intent-from-local-git","dependencies":[{"supplier":{"identity":"SEED-430#read-published-project-data-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git"},"implementation":"Board-opening test fixtures that publish through real routed Git origins","rationale":"The Board's Git read can only be proved where the suites hold a real origin at the answered revision; switching it first would break every Board open in the suites.","condition":"SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.","state":"satisfied","resolution":{"revision":"1e2edf48ff3abdb521ad2bef8828b47dafa80eef","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git","summary":"Origin main accepted f05e15351e85617fab1bf8fa97b8f7f6c0eb7568. At the before-cleanup revision, plan 819 slices 1-4 are done: publishCommittedOrigin routes its origin through every dashboard HOME its fake GitHub serves and keeps the origin's main at the answered revision; publishes() without a revision commits a real origin that serving by name routes, with a republication replacing only its own earlier route; the default answer commits a real origin linked for the seeded projects; answer wrappers keep their origin. committed-origin-actions.spec.ts checks ls-remote under the dashboard HOME, and both full suites passed on each slice. Intent Coverage at 4baf31b4f found the republication path missing from maintained checks; plan 824 slice 6 owns that proof.\nCondition satisfied: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nCondition satisfied: SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nAccepted integration: f05e15351e85617fab1bf8fa97b8f7f6c0eb7568 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#follow-published-progress-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git"},"implementation":"The shared verified project refresh over trunk and watched branches","rationale":"Intent must share the Board’s admitted revision and the verified local objects for that revision. A separate resolver could show divergent published pins in the same view.","condition":"SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.","state":"satisfied","resolution":{"revision":"00f50db1827d870ecd899ba2e3cde097f7c38300","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git","summary":"Plan 823 slices 8–10 and obligations G1–G2 verify that the Board checks trunk and the authorized watched heads in Git, validates that the objects are locally readable, and publishes those heads and time in one durable confirmation. The real HTTP and stream boundary verifies fresh demand receives the next eligible check within its own wait bound. The real-origin deletion and race cases verify unavailable or unverified heads preserve the prior confirmation.\nCondition satisfied: SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.\nAccepted integration: 57d07d1a23d4ddef7b903aaae3e5f090ace90b11 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#read-board-records-at-published-pins","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins"},"implementation":"Pinned Git reads of published records at the verified revision","rationale":"Intent must share the Board’s admitted revision and the verified local objects for that revision. A separate resolver could show divergent published pins in the same view.","condition":"SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.","state":"satisfied","resolution":{"revision":"d87a0a87e63612378a454e378606cb00bd49dcbf","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins","summary":"Plan 887 slices 3 through 6 verify exact records at the displayed Review Git revision with no execution checkout and zero GitHub API calls for those records. Focused observations separate missing from unreadable data, retain admitted branch plans after rewrite and garbage collection, and reconcile verified publication from local history.\nCondition satisfied: SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.\nAccepted integration: c2082ac8ea045340ac4b2adac5bd0edbf15b969f on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#share-one-refresh-across-board-and-review","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review"},"implementation":"One bounded project refresh shared by the Board and the Review repository","rationale":"Intent must share the Board’s admitted revision and the verified local objects for that revision. A separate resolver could show divergent published pins in the same view.","condition":"SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.","state":"satisfied","resolution":{"revision":"cbf6cd647560f2660b0ec1b185e69f2174d637de","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review","summary":"Plan 888 slices 1–6 (all done, obligations settled) delivered at accepted integration cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/main: localBoundaries() creates one ProjectRefresh per server mount and passes the same instance to the authenticated read (Board) and launch/Review boundaries; confirmOriginTrunk (originTrunkConfirmation.ts) confirms trunk and watched branches into the Review repository behind one shared check with fresh demand and a bounded wait (SharedVerifiedOriginTrunk); Done Review opens read that confirmed trunk (storyReviewConfirmedTrunk.ts), proved by story-review-shared-board-trunk.spec.ts (one advertisement and one fetch for a Board read and a Done open on one refresh). Intent reads at a published trunk revision; the Board's admitted revision and its verified local objects now come from that one shared refresh in the Review repository, so a separate resolver is unnecessary. Taken, landing, session and cold Review opens moving onto the refresh belong to SEED-430#move-remaining-review-opens-onto-shared-refresh, which Intent's trunk reads do not require.\nCondition satisfied: SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.\nAccepted integration: cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/902-browse-published-intent-from-local-git/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"3cd07f9d4846fca35171a90684ce1b34e07c818eba1b1b2484a654a6484ca207","plan":"f654dbd482ebe29c2720ca88e08e0500de55c04e3b6b684ccd543f7736ea883f"}}
```

**Goal.** A developer can browse Intent at a published revision and inspect
the history behind its source and agent assignment using the same local
project history as the Board. Intent and attribution stop spending the
GitHub API budget on Git data, and they show the revision the Board shows.

**Scope.**

- Read Intent's published Git data from the project's Review repository at
  the requested revision: the Intent location settings, each location's
  recursive tree, an Intent-selected file's text (`file-at` for a path the
  revision's Intent locations select), and the Test Optimization Candidates
  record.
- Admit a revision the way Project Intent's tree and file browse already
  does ([projectBrowseRead.ts](../../dashboard/server/projectBrowseRead.ts)):
  the fetched target contains it; a cold read joins the Review repository's
  shared target sync, and a warm one fetches nothing. A revision the target
  does not contain is refused as unpublished.
- Read path history from local Git: when a path was last committed as of a
  Board-admitted pin, both on trunk and at a verified story branch head.
- Walk an agent profile's current allocation back to its adding commit in
  local Git, with the walk's existing rule: a modification continues it, and
  anything else ends it without an addition, so an older allocation of the
  same rotating name never supplies the addition. Git supplies the adding
  commit, committer name and date.
- GitHub supplies only the account and avatar facts for that exact adding
  commit, one commit lookup remembered by commit. Its existing failure
  outcomes and the avatar read's admission stay unchanged.
- Keep outcomes distinct: an unpublished revision, a path the revision's
  Intent locations or Board records do not reach, a path absent at an
  admitted revision (absent settings, no candidates, missing file), and Git
  data that cannot be read locally (unreadable settings, unreadable
  candidates, unavailable file or history).

**Scope limits.** This story does not move the shared refresh's Review opens
(SEED-430#move-remaining-review-opens-onto-shared-refresh owns them), change
how Intent or attribution is presented, or move account and avatar facts off
GitHub.

**Key examples.**

- A confirmed published view at revision R whose settings declare a
  location → the developer opens Intent → the locations and their selected
  files appear, with zero GitHub API calls and no remote Git operation.
- Same view → the developer opens a selected source file → its text at R
  appears, read locally; a path no Intent location selects at R is still
  unreachable.
- R has no `.planning/TEST-OPTIMIZATION-CANDIDATES.md` → candidates show as
  absent; when the Review repository cannot read R's object for it, they show
  as unreadable.
- An agent profile added in commit A and modified in B → attribution names A,
  its committer and date from local Git, and the account and avatar GitHub
  matches for A; a rename or removal between A and R yields no addition.
- A Taken story branch head H that the Board verified → the plan's last
  commit time at H comes from local Git.
- A revision the fetched target does not contain, after the cold read's
  shared sync → the Intent read is refused as unpublished, without a GitHub
  fallback.

**Evaluation.** From a confirmed published view, open Intent, browse the
selected tree, open a source file, and check candidate and allocation
evidence. Verify the exact paths and commits with zero GitHub API calls or
remote Git operations for the Git data. Verify provider enrichment separately.
Capture cold and warm counts and timings for the migrated entry points.

**Source.** Split from [SEED-430](SEED-430-read-published-project-data-from-local-git.md).
Begin with [Intent locations](../../dashboard/server/intentLocationsRead.ts),
[candidates](../../dashboard/server/intentCandidatesRead.ts),
[path commit time](../../dashboard/server/ghCommitTime.ts),
[profile addition](../../dashboard/server/ghProfileAddition.ts), and
[attribution](../../dashboard/server/additionRead.ts).
Project Intent's whole-project tree and file reads already come from the
Review repository through
[projectBrowseRead.ts](../../dashboard/server/projectBrowseRead.ts); start
from it. What remains is the story-scope generic `file-at` read, locations,
candidates, path history and attribution. The zero-GitHub-call evaluation can
reuse the `noteProjectFileReads` request count in
[intentCodeBrowsePage.ts](../../dashboard/test-support/intentCodeBrowsePage.ts).
