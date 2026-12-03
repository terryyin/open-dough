---
id: SEED-418
status: active
planted: 2026-11-20
planted_during: Terry's review of cross-machine session attribution and follow-up context
trigger_when: selected from the product backlog
scope: published session attribution and Intent review
---

# SEED-418 — Review published changes by session

A developer should be able to find what a session contributed from any machine with the project repository. Today a completed story can be reconstructed from published history, while session comparisons depend on local launch records. [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state) places the published association in the repository.

The [unified Intent review seed](https://github.com/terryyin/open-dough/blob/683bdd7d57da7559f695373d3f8424fc70dbb4a4/.planning/seeds/SEED-420-unified-intent-review.md) owns
the review destination and the Recent stories regression.
[Ad hoc story admission](https://github.com/terryyin/open-dough/blob/1ee3eb03b59a2133fdb73dddaf28c9d44fef2de8/.planning/seeds/SEED-439-complete-story-linked-ad-hoc-sessions.md#complete-story-linked-ad-hoc-sessions)
owns story association at startup. This seed owns session attribution and session
scope in Intent.

<a id="recover-expired-session-reviews"></a>

### Recover expired session reviews from Git history

**Identity:** SEED-418#recover-expired-session-reviews
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-418#recover-expired-session-reviews","dependencies":[{"supplier":{"identity":"SEED-418#review-published-session-changes","href":"seeds/SEED-418-review-published-session-changes.md#review-published-session-changes"},"implementation":"Published session record contract and Dashboard reader","rationale":"Historical recovery reads the same published record format and reviews it through the same reader.","condition":"A published session record can be read and reviewed by UUID from a machine without local launch history.","state":"satisfied","resolution":{"revision":"2d82175d5ba4b7cdaba48cfa8312cfa261de4816","path":".planning/seeds/SEED-418-review-published-session-changes.md#review-published-session-changes","summary":"Satisfied. A published record is read by UUID at the configured project's fetched trunk and reviewed through the review routes without local launch history: backend published-session-review specs and the E2E e2e/sessions/recently-done-published-session-second-machine.spec.ts prove it. Its dependency on SEED-418#attribute-every-workflow-session-record still blocks it.\nCondition satisfied: A published session record can be read and reviewed by UUID from a machine without local launch history.\nAccepted integration: 8be1d19835f1448ceb5a70342bf35fe122739408 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-418#attribute-every-workflow-session-record","href":"seeds/SEED-418-review-published-session-changes.md#attribute-every-workflow-session-record"},"implementation":"Story association of published records","rationale":"Historical recovery needs records that carry their stable UUID and story association.","condition":"Session JSON records are published with stable UUIDs and story association.","state":"satisfied","resolution":{"revision":"c546ff771b47b42f549a153cbbef4604bb89560d","path":".planning/seeds/SEED-418-review-published-session-changes.md#attribute-every-workflow-session-record","summary":"Satisfied: records are published under stable launch or retained native UUIDs and carry story association when present. Delivered at before-cleanup c546ff771 and integrated on main at 3dbaff36c. Proof: Land closes (Distribution/tests/skills/dough-land/session-record-publication.test.mjs, session-close-resume.test.mjs), Trunk Mode wrap-up (dough-story-wrap-up/trunk-closure-session-record*.test.mjs read from a default-branch-only clone), Story Branch wrap-up (story-branch-session-record.test.mjs), refinement and ad hoc follow-up Lands (dough-story-refinement/preparation-*session-record-land.test.mjs), and another machine reviewing each range (e2e/sessions/recently-done-published-sessions.spec.ts).\nCondition satisfied: Session JSON records are published with stable UUIDs and story association.\nAccepted integration: 3dbaff36c0b21730ff23ba5948b5199522b0f103 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-418#expire-published-session-records","href":"seeds/SEED-418-review-published-session-changes.md#expire-published-session-records"},"implementation":"30-day expiry and pruning of published records","rationale":"Historical recovery applies only once records actually age out of the current snapshot.","condition":"Published session records leave current review 30 days after close, and an authorized session-record publication prunes their files from the current snapshot.","state":"satisfied","resolution":{"revision":"16cebb43ec9588615183f7286427a62a3ee85a55","path":".planning/seeds/SEED-418-review-published-session-changes.md#expire-published-session-records","summary":"Satisfied: a published record past 30 days from its sealed closedAt answers 404 'This project published no such session.' for UUID review and file reads (dashboard/backend-tests/review/published-session-expiry.spec.ts) and leaves Recently done (dashboard/frontend-tests/sessions/recently-done-expired-published-sessions.spec.ts), by the shared isCurrentSessionRecord rule. Every session-record commit through sealed-session-record.mjs removes expired record files in the same commit, keeps live and unreadable ones, earlier snapshots keep them, and a concurrent writer's prune rebases cleanly (Distribution/tests/skills/dough-land/session-record-pruning.test.mjs). Plan 767 at the before-cleanup revision. A retried record commit after a failure can leave a prune staged; correction SEED-418#prune-expired-records-after-a-retried-record-commit is queued.\nCondition satisfied: Published session records leave current review 30 days after close, and an authorized session-record publication prunes their files from the current snapshot.\nAccepted integration: 894d3f45a9990676cd95e4bcfdbbcc8e952af171 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/968-recover-expired-session-reviews/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f3fb131dab01d903b1e703f04f7e2321cba16f827737900346312922df82aa41","plan":"4d8eaf557adfa43957f735819ae932b3fe195618e308049acf89a8fe8f805ff8"}}
```

**Goal.** A developer can find and review what a session published after its
record has aged out and been pruned, including from a second machine with no
local launch history.

**Scope.** In Review changes, open the selected project's **Session history**
to find pruned records by browsing their close time, workflow, UUID, and
story association when present. Opening a session shows its original
published ranges and lets the developer inspect the files and diffs for
each range. A standalone session opens with its own comparison and no
story association. History comes from the project's published Git trunk.
When history cannot be read, show the reason and let the developer retry.

Keep the 30-day window for Recently done and current session review.
Reading history makes no changes to session records. Historical combined
comparisons, follow-up actions, and transcript recovery are outside this story.

**Key examples**

- A story-linked refinement published two ranges. A later trunk commit
  prunes its record after expiry. On a second machine, a developer finds it
  in Session history with its original UUID and story. Each range shows
  its own changes, with unrelated intervening and later work excluded.
- A standalone ad hoc session's record was also pruned. The developer can
  browse to it and inspect its file diff without selecting a story.
- A current session is available through its existing review action.
  Pruned sessions remain absent from Recently done. A project with no
  qualifying records shows an empty history, while a failed history read
  shows an unavailable state.

<a id="record-default-checkout-closes-under-their-own-session"></a>

### Record default-checkout closes under their own session

**Identity:** SEED-418#record-default-checkout-closes-under-their-own-session
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/971-record-default-checkout-closes-under-their-own-session/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"dd1b2d9dc449886830f9b006ac210b38a06c95333710d687ee6cd2bd96821b70","plan":"59d27ce2ac37f022d2f8a3ee701e846c9a5726f282560d240dabfa23d6d25227"}}
```

**Goal.** A developer reviewing published sessions finds every Dashboard
session that landed from the default checkout under its own record. Its record
names its own launch and story, never an earlier session's.

**Scope.** A Dough Land session close on the default checkout records the launch
that did the work, including a follow-up launch on a Done story that worked on
the default branch without branch entry. Stale native session evidence never
supplies a close's identity. Admission no longer leaves the borrowed checkout's
evidence open after wrap-up publishes that session's record. When a close
cannot name its own session, it stops before publishing work and says why.

**Key examples**

- An admitted ad hoc session runs natively in the default checkout and is
  finished by Story Wrap Up from its claim worktree. That session's record is
  published, and the default checkout keeps no open evidence for it.
- A later follow-up launch works on `main` in the default checkout and lands
  through Dough Land without a landing context. Its record names that
  follow-up's launch and Done story.
- A close finds unclosed native evidence whose session record is already
  on trunk. It never binds to that session.

**Evidence.** Observed on 2026-12-04. Admitted session `6908afb5…`
(SEED-454#ad-hoc-work) was wrapped up from a claim worktree on 2026-12-02 and
its record was published (`c029000e0`). `adoptAdmittedSession` in
`dough-story-wrap-up/scripts/trunk-closure-admitted-session.mjs` leaves the
borrowed checkout unchanged, so `.git/open-dough/session-record` in the
default checkout stayed open. The SEED-398 follow-up launch `12a3e0cd…` had no
`landing-context.json`: the Dashboard writes one only for an established
workspace or after branch entry. Its Dough Land close therefore fell back to
the native evidence in `dough-execute-plan/scripts/session-close-identity.mjs`.
It was refused with `session-story-conflict`, then with
`session-record-conflict` against `6908afb5…`. The work itself was accepted
(`5009c751b`), and the record was published by hand afterwards (`57133834f`).
