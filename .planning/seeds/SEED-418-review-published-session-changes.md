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

<a id="review-selected-sessions-together"></a>

### Review the combined changes of selected sessions

**Identity:** SEED-418#review-selected-sessions-together
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-418#review-selected-sessions-together","dependencies":[{"supplier":{"identity":"SEED-418#select-a-story-session-for-review","href":"seeds/SEED-418-review-published-session-changes.md#select-a-story-session-for-review"},"implementation":"Individual session selection in story review","rationale":"A reviewer needs to identify the available story sessions and their individual comparisons before choosing a subset.","condition":"The story review offers individually identifiable sessions with their recorded comparisons.","state":"satisfied","resolution":{"revision":"d60293a1adee86582e595aa450738616b4954f38","path":".planning/seeds/SEED-418-review-published-session-changes.md#select-a-story-session-for-review","summary":"Satisfied. Intent's Sessions choice lists each completed session of the story once, named by workflow and launch or close time, and each chosen session reads its own recorded comparison and ranges by published UUID (or says it published none). Proof: intent-story-compare-sessions.spec.ts, intent-story-compare-session-runs.spec.ts, e2e/intent/intent-session-scope.spec.ts, e2e/sessions/recently-done-published-sessions.spec.ts. Known limit: two sessions of one workflow closed in the same second share a label.\nCondition satisfied: The story review offers individually identifiable sessions with their recorded comparisons.\nAccepted integration: 01894a4f377ddc94c51a171b6c23cd652eac0e9d on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/915-review-selected-sessions-together/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"ff4ed1e38ef03314cd43cbafa6239fbe3b78b844e8bdb0a7028b3640bcedb003","plan":"fb0459b74dd3b13860a299f41dd1d5bd6778c1c42068feabece00016c52b2453"}}
```

**Goal:** A reviewer of a story with several sessions, such as an execution
and a later fix, sees what those sessions together changed instead of
assembling it from each session's comparison. The review then answers "what
did this work finally do", which supports judging the story's published
changes by who contributed them.

**Scope:**

- Required behavior:
  - Intent's existing review-scope picker (Whole story or its sessions) lets
    the reviewer choose one or several of the story's sessions. Choosing one
    session behaves as it does today.
  - Several chosen sessions show one combined comparison: the net effect of
    every published range of each chosen session, applied in recorded order.
    A line changed by one chosen session and changed again by a later one
    shows only its final version.
  - Work between chosen ranges that no chosen session recorded, such as a
    skipped session of the story or an unrelated trunk commit, is left out of
    the combined comparison.
  - When a chosen range's changes cannot be applied without such left-out
    work, the review says which chosen sessions could not be combined and why,
    and offers each chosen session's own comparison instead of a partial
    result.
  - Each chosen session stays identifiable: the picker names every chosen
    session, and the reviewer can narrow back to any one of them to inspect
    its own contribution.
  - The chosen sessions survive refreshes and the other comparison controls of
    the review, and are discarded only where a single-session choice is
    discarded today (another story, or the story's opening changes).
  - Proof for a combined comparison names the measured revisions of the chosen
    ranges and offers each range's own evidence, because the combined result
    has no build of its own.
- Required restrictions: none beyond today's single-session rules (a session
  must belong to the story and have a current published record to be read).
- Scope limits:
  - No per-line attribution of which session made a change in the combined
    comparison; narrowing to one session is the inspection path.
  - No combination of Whole story with sessions, and no combination across
    stories.
  - The Recently done sidebar's cross-project review-status limit (rows of a
    project not shown judge from local `doneAt`) stays as it is; it belongs
    to that sidebar, not to combining sessions.
- Boundary assumptions:
  - Combining works from the chosen sessions' published records and the
    project's Review repository objects alone, so a second machine without
    launch history combines the same way.
  - Intent's summary keeps one chosen-scope value (today `sessionChosen` and
    `session` both derive from one key); several sessions extend that one
    value rather than adding a parallel one.

**Key examples:**

1. A story has an execution session and a later fix session, published back to
   back. The reviewer chooses both → one comparison from the execution's base
   to the fix's result; a line the execution added and the fix corrected
   appears once, in its corrected form.
2. A story has execution, a refinement follow-up, and a fix; an unrelated
   trunk commit landed between execution and the fix. The reviewer chooses
   execution and fix → the combined comparison holds both sessions' changes
   and neither the follow-up's nor the trunk commit's.
3. The fix edits lines that only the skipped follow-up had introduced. The
   reviewer chooses execution and fix → the review explains that the fix
   cannot be combined without the follow-up's changes and offers the
   execution's and the fix's comparisons separately.
4. With execution and fix chosen, the reviewer refreshes the review → both
   stay chosen and the combined comparison is shown again. Narrowing the
   choice to the fix alone shows the fix's own comparison, as today.
5. With execution and fix chosen, Proof lists the execution's and the fix's
   measured revisions, each with its own evidence, rather than a judgment of
   the combined result.

<a id="order-combined-sessions-by-history"></a>

### Keep combined session comparisons faithful to history

**Identity:** SEED-418#order-combined-sessions-by-history
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/917-order-combined-sessions-by-history/PLAN.md"}
```

**Goal:** A reviewer who chooses several published sessions together sees
every chosen session's changes, even when the sessions closed in a different
order from the order their ranges landed, and learns which chosen session
stops the comparison when one cannot be read.

**Scope:** Correct the combined comparison delivered by
[Review the combined changes of selected sessions](#review-selected-sessions-together):
apply chosen ranges in Git history order, name the chosen session lacking a
published record, refuse a range choice on a combined read, and word combined
read failures for several sessions. Plan:
[917](../slice-plans/917-order-combined-sessions-by-history/PLAN.md).

<a id="recover-expired-session-reviews"></a>

### Recover expired session reviews from Git history

**Identity:** SEED-418#recover-expired-session-reviews
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-418#recover-expired-session-reviews","dependencies":[{"supplier":{"identity":"SEED-418#review-published-session-changes","href":"seeds/SEED-418-review-published-session-changes.md#review-published-session-changes"},"implementation":"Published session record contract and Dashboard reader","rationale":"Historical recovery reads the same published record format and reviews it through the same reader.","condition":"A published session record can be read and reviewed by UUID from a machine without local launch history.","state":"satisfied","resolution":{"revision":"2d82175d5ba4b7cdaba48cfa8312cfa261de4816","path":".planning/seeds/SEED-418-review-published-session-changes.md#review-published-session-changes","summary":"Satisfied. A published record is read by UUID at the configured project's fetched trunk and reviewed through the review routes without local launch history: backend published-session-review specs and the E2E e2e/sessions/recently-done-published-session-second-machine.spec.ts prove it. Its dependency on SEED-418#attribute-every-workflow-session-record still blocks it.\nCondition satisfied: A published session record can be read and reviewed by UUID from a machine without local launch history.\nAccepted integration: 8be1d19835f1448ceb5a70342bf35fe122739408 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-418#attribute-every-workflow-session-record","href":"seeds/SEED-418-review-published-session-changes.md#attribute-every-workflow-session-record"},"implementation":"Story association of published records","rationale":"Historical recovery needs records that carry their stable UUID and story association.","condition":"Session JSON records are published with stable UUIDs and story association.","state":"satisfied","resolution":{"revision":"c546ff771b47b42f549a153cbbef4604bb89560d","path":".planning/seeds/SEED-418-review-published-session-changes.md#attribute-every-workflow-session-record","summary":"Satisfied: records are published under stable launch or retained native UUIDs and carry story association when present. Delivered at before-cleanup c546ff771 and integrated on main at 3dbaff36c. Proof: Land closes (Distribution/tests/skills/dough-land/session-record-publication.test.mjs, session-close-resume.test.mjs), Trunk Mode wrap-up (dough-story-wrap-up/trunk-closure-session-record*.test.mjs read from a default-branch-only clone), Story Branch wrap-up (story-branch-session-record.test.mjs), refinement and ad hoc follow-up Lands (dough-story-refinement/preparation-*session-record-land.test.mjs), and another machine reviewing each range (e2e/sessions/recently-done-published-sessions.spec.ts).\nCondition satisfied: Session JSON records are published with stable UUIDs and story association.\nAccepted integration: 3dbaff36c0b21730ff23ba5948b5199522b0f103 on origin/refs/heads/main."}},{"supplier":{"identity":"SEED-418#expire-published-session-records","href":"seeds/SEED-418-review-published-session-changes.md#expire-published-session-records"},"implementation":"30-day expiry and pruning of published records","rationale":"Historical recovery applies only once records actually age out of the current snapshot.","condition":"Published session records leave current review 30 days after close, and an authorized session-record publication prunes their files from the current snapshot.","state":"satisfied","resolution":{"revision":"16cebb43ec9588615183f7286427a62a3ee85a55","path":".planning/seeds/SEED-418-review-published-session-changes.md#expire-published-session-records","summary":"Satisfied: a published record past 30 days from its sealed closedAt answers 404 'This project published no such session.' for UUID review and file reads (dashboard/backend-tests/review/published-session-expiry.spec.ts) and leaves Recently done (dashboard/frontend-tests/sessions/recently-done-expired-published-sessions.spec.ts), by the shared isCurrentSessionRecord rule. Every session-record commit through sealed-session-record.mjs removes expired record files in the same commit, keeps live and unreadable ones, earlier snapshots keep them, and a concurrent writer's prune rebases cleanly (Distribution/tests/skills/dough-land/session-record-pruning.test.mjs). Plan 767 at the before-cleanup revision. A retried record commit after a failure can leave a prune staged; correction SEED-418#prune-expired-records-after-a-retried-record-commit is queued.\nCondition satisfied: Published session records leave current review 30 days after close, and an authorized session-record publication prunes their files from the current snapshot.\nAccepted integration: 894d3f45a9990676cd95e4bcfdbbcc8e952af171 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

After the 30-day window removes a published session file from the current snapshot, a developer can find that session and review its contribution using the record in published Git history. Recover its original UUID, story association when present, and recorded comparison. Check from a second machine with no local launch history. This covers sessions for which the workflow previously published a record.
