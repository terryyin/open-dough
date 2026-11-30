---
id: SEED-435
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-435 — Read published Git inputs to CI from local Git

<a id="read-published-ci-inputs-from-local-git"></a>

### Read published Git inputs to CI from local Git

**Identity:** SEED-435#read-published-ci-inputs-from-local-git
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-435#read-published-ci-inputs-from-local-git","dependencies":[{"supplier":{"identity":"SEED-430#read-published-project-data-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git"},"implementation":"Board-opening test fixtures that publish through real routed Git origins","rationale":"The Board's Git read can only be proved where the suites hold a real origin at the answered revision; switching it first would break every Board open in the suites.","condition":"SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.","state":"satisfied","resolution":{"revision":"1e2edf48ff3abdb521ad2bef8828b47dafa80eef","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-published-project-data-from-local-git","summary":"Origin main accepted f05e15351e85617fab1bf8fa97b8f7f6c0eb7568. At the before-cleanup revision, plan 819 slices 1-4 are done: publishCommittedOrigin routes its origin through every dashboard HOME its fake GitHub serves and keeps the origin's main at the answered revision; publishes() without a revision commits a real origin that serving by name routes, with a republication replacing only its own earlier route; the default answer commits a real origin linked for the seeded projects; answer wrappers keep their origin. committed-origin-actions.spec.ts checks ls-remote under the dashboard HOME, and both full suites passed on each slice. Intent Coverage at 4baf31b4f found the republication path missing from maintained checks; plan 824 slice 6 owns that proof.\nCondition satisfied: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nCondition satisfied: SEED-430#read-published-project-data-from-local-git has landed on origin/main: committed origins, publishes() and the default answer publish through real routed origins whose main holds the answered revision.\nAccepted integration: f05e15351e85617fab1bf8fa97b8f7f6c0eb7568 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#follow-published-progress-from-local-git","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git"},"implementation":"The shared verified project refresh over trunk and watched branches","rationale":"CI display and pre-launch judgment need the same published branch evidence as the Board. A separate CI fetch cannot provide the shared observation or its freshness guarantees.","condition":"SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.","state":"satisfied","resolution":{"revision":"00f50db1827d870ecd899ba2e3cde097f7c38300","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#follow-published-progress-from-local-git","summary":"Plan 823 slices 8–10 and obligations G1–G2 verify that the Board checks trunk and the authorized watched heads in Git, validates that the objects are locally readable, and publishes those heads and time in one durable confirmation. The real HTTP and stream boundary verifies fresh demand receives the next eligible check within its own wait bound. The real-origin deletion and race cases verify unavailable or unverified heads preserve the prior confirmation.\nCondition satisfied: SEED-430#follow-published-progress-from-local-git has landed on origin/main: the Board's verified check publishes locally readable trunk and watched branch revisions and can require a new check within the caller's wait bound.\nAccepted integration: 57d07d1a23d4ddef7b903aaae3e5f090ace90b11 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#read-board-records-at-published-pins","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins"},"implementation":"Pinned Git reads of published records at the verified revision","rationale":"CI display and pre-launch judgment need the same published branch evidence as the Board. A separate CI fetch cannot provide the shared observation or its freshness guarantees.","condition":"SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.","state":"satisfied","resolution":{"revision":"d87a0a87e63612378a454e378606cb00bd49dcbf","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#read-board-records-at-published-pins","summary":"Plan 887 slices 3 through 6 verify exact records at the displayed Review Git revision with no execution checkout and zero GitHub API calls for those records. Focused observations separate missing from unreadable data, retain admitted branch plans after rewrite and garbage collection, and reconcile verified publication from local history.\nCondition satisfied: SEED-430#read-board-records-at-published-pins has landed on origin/main: published records read locally at the admitted pin with zero GitHub API calls.\nAccepted integration: c2082ac8ea045340ac4b2adac5bd0edbf15b969f on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#share-one-refresh-across-board-and-review","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review"},"implementation":"One bounded project refresh shared by the Board and the Review repository","rationale":"CI display and pre-launch judgment need the same published branch evidence as the Board. A separate CI fetch cannot provide the shared observation or its freshness guarantees.","condition":"SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.","state":"satisfied","resolution":{"revision":"cbf6cd647560f2660b0ec1b185e69f2174d637de","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#share-one-refresh-across-board-and-review","summary":"Plan 888 slices 1–6 (all done, obligations settled) delivered at accepted integration cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/main: localBoundaries() creates one ProjectRefresh per server mount and passes the same instance to the authenticated read (Board) and launch/Review boundaries; confirmOriginTrunk (originTrunkConfirmation.ts) confirms trunk and watched branches into the Review repository behind one shared check with fresh demand and a bounded wait (SharedVerifiedOriginTrunk); Done Review opens read that confirmed trunk (storyReviewConfirmedTrunk.ts), proved by story-review-shared-board-trunk.spec.ts (one advertisement and one fetch for a Board read and a Done open on one refresh). The shared check already confirms the Board's watched branch heads, including admitted Taken claims, with the freshness rule CI launch judgment needs, readable from the Review repository with the execution checkout absent. Required refs for branches outside the Board's watch set remain in SEED-430#move-remaining-review-opens-onto-shared-refresh; refinement may add that dependency if CI needs them.\nCondition satisfied: SEED-430#share-one-refresh-across-board-and-review has landed on origin/main: Board and Review use one bounded project refresh.\nAccepted integration: cd5df10cf2a35a6596129b0ccdfb5def2470e006 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-430#move-remaining-review-opens-onto-shared-refresh","href":"seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh"},"implementation":"Shared refresh demands for explicitly required refs with verified coverage kept separate from Board watches.","rationale":"CI status already accepts a safe named branch without a Board watch. A Taken claim can also name a branch outside the watch set. The existing watched-branch snapshot cannot establish whether that branch is present or absent. The shared refresh supplier owns the required-ref contract and its concurrency proof, which the CI consumers need to avoid a second Git lookup.","condition":"Origin main contains the shared refresh's required-ref demand and proof that it returns a verified head or confirmed absence for a requested branch without adding a Board watch.","state":"waiting","resolution":{"revision":"fd4cb4398f0d2d6b0bd8567fbb15a244088abc1d","path":".planning/seeds/SEED-430-read-published-project-data-from-local-git.md#move-remaining-review-opens-onto-shared-refresh","summary":"Partly delivered at e506c230c: SharedVerifiedOriginTrunk.demand takes `required`, the next check advertises and transfers the required head and verifies it, and coverage stays apart from Board `branches` (shared-origin-trunk-required-branch.spec.ts). Still missing: proof that a required branch absent on origin is answered as a confirmed absence (`head: null`) — only watched-branch absence is proved — and a required branch's race or transport failure still fails the whole check. Next action: SEED-430#resume-cold-review-from-shared-check plan 911 slice 3 isolates a required branch's failure to its demand; add the required-absence case there, then revisit this dependency.\nCondition remains unresolved: Origin main contains the shared refresh's required-ref demand and proof that it returns a verified head or confirmed absence for a requested branch without adding a Board watch.\nAccepted integration: e506c230c7586b9f0e2e92a058fabbfe6b32cab2 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/905-read-published-ci-inputs-from-local-git/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"48c9c3a6f4a2d6be7b9725354054b8fee789dfc7425232e75d0df583781cbee8","plan":"be575d1ada9ffee393913275233ca66f6c722a70caf577cadddba206c16282c1"}}
```

**Goal.** A developer inspecting CI or starting work can judge the selected
check against the publication the Dashboard verified. The Dashboard can read
the published Git inputs when the execution checkout is absent or behind.

**Scope.** Use the project's shared origin refresh to resolve the configured
trunk and the exact story branch when a CI read needs it. Read commit subjects,
first-parent history and published comparison endpoints from the Review
repository at the admitted commits. Taken comparisons derive the claim and its
parent from that trunk and use the confirmed branch tip or trunk tip for the
provisional result. Retained history uses locally held Git ancestry to place
recorded landings and measured builds in order. Keep the exact-run rules and
distinguish a missing run, an origin-confirmed absent branch, and evidence the
Dashboard could not read.

A new execution start requires a successful Git check that began after the
launch asks. A stale or unrecorded confirmation cannot establish a fresh CI
result. Keep the existing confirmation flow for non-pass judgments. Kept CI
status reads use the existing kept answer without a remote request.

**Scope limits.** CI providers continue to supply runs, workflows, jobs, artifacts,
and adapter discovery. Local CI configuration, adapter execution, actual launch
actions and landing capture retain their existing requirements. The work covers
the Git inputs used to answer these Dashboard reads and the pre-launch
judgment. It does not move CI collection or change its retention rules.

**Key examples**

- Origin publishes a head beyond the execution checkout. The selected check
  has a completed run at a first-parent ancestor and no run at the head.
  Intent reports the ancestor's subject and run, and counts the later commit
  from the verified Git history. A kept read makes no remote request.
- A previously passing project cannot reach origin when a developer starts new
  execution. Its kept pass remains available to Intent. Pre-acceptance reports
  the current Git failure through the unread judgment without using the prior
  pass to admit the start.
- A Taken Story Branch tip advances while trunk stays fixed. Intent compares
  the claim parent's baseline to the newly confirmed tip's provisional build.
  In Trunk Mode it uses confirmed trunk for the provisional result. If origin
  confirms the recorded branch is gone, the branch evidence is unavailable.
  A failed check cannot establish that the branch is gone.
- A retained landing and its earlier and later measured builds are readable in
  Review while the execution checkout is absent. An earlier landing's history
  excludes a build measured after it, even when their timestamps tie.

**Evaluation.** Observe exact revisions, verdicts and run identities on the
Dashboard and at the launch boundary. Record origin Git operations and CI
provider requests to show that Git acquisition belongs to the shared refresh
and historical reads use the admitted objects locally.

**Source.** Split from [SEED-430](SEED-430-read-published-project-data-from-local-git.md).
Begin with [branch history](../../dashboard/server/baseCiGitHubReads.ts),
[CI judgment](../../dashboard/server/baseCiJudgment.ts),
[Taken endpoints](../../dashboard/server/takenStoryEndpoints.ts),
[revision history](../../dashboard/server/baseCiRevisionGit.ts), and
[landing order](../../dashboard/server/intentCiHistoryRead.ts).
