# Save a reorder over compatible backlog changes

**Identity:** SEED-386#save-a-reorder-over-compatible-backlog-changes

**Source:** [Save a reorder over compatible backlog changes](../../seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#save-a-reorder-over-compatible-backlog-changes)

## Goal and scope

A developer's Backlog edit survives someone else's backlog change. Save
reconciles the two and publishes one commit, or publishes nothing and names the
disputed stories. The source holds the examples and exclusions. Assume the
editable Board and explicit Save as delivered.

## Current decisions

- **One reconciliation rule.** `mergeBacklogs` in
  [product-backlog-merge.mjs](../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-merge.mjs)
  already decides every backlog merge and rebase. Save, its recovery check and
  the Git adapter all use it. Add no second order rule to the Dashboard.
- **Reconcile in the publisher's object-only repository.** The rebase adapter
  accepts a clean rebase only when the result equals `mergeBacklogs` of base,
  branch and destination. Calling that function on the three pinned texts and
  committing on the fetched tip gives the same decision without a checkout,
  whose filters and links
  [the publisher](../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-publish.mjs)
  deliberately avoids. This replaces the source's earlier wording of a local
  commit rebased in a worktree. The draft's commit has trunk as its parent.
- **One pure operation for both callers.** Add
  `product-backlog-reconcile-reorder.mjs`. It takes the base text, the ordered
  identities and the current text. It returns the current text with the merged
  queue order and whether that changed, or throws a `BacklogError` that names the
  disputed stories. With the current text equal to the base it is `reorderQueue`.
  Otherwise it merges the base, the reordered base and the current text, then
  applies the merged queue order to the current text with `reorderQueue`, so every
  byte outside the queue entries stays as published. The publisher and the
  browser's recovery check call it. Keep it free of `node:` imports.
- **Independent priority changes.** Extend `mergeOrder`. When both sides changed
  the shared order differently, decide each pair of shared entries. Take the
  ancestor's order unless a side inverted the pair. A pair that only one side
  inverted needs an entry that only that side moved, under `reorderedWork`.
  Otherwise both sides moved the same entry to different places, which is a
  conflict. A result with no single total order is a conflict too.
- **Work added last stays last.** The queue rule places an addition after the
  surviving entry it follows. When the other version moves that entry up, work
  queued last moves up with it. The source's first example needs it to stay last,
  so an addition with no surviving entry after it in its own version goes after
  the last settled entry. Additions elsewhere keep following the entry above them,
  and two additions in one place are still refused. This is part of the shared
  rule, so agents' merges and rebases gain it too.
- **Naming a dispute.** `mergeBacklogs` refusals speak of branch versions and hand
  repair, which suits agents. Carry the disputed identities on the thrown error as
  data and let the publisher write the developer's sentence, with story titles,
  such as: Your order and the one on origin disagree about “B” and “C”. Name at
  most two stories and count the rest, so the status fits a phone. An order
  dispute names the entries both sides moved, or every moved entry when the
  combined order is circular. Keep the agents' messages as they are.
- **Result contract.** Add `{ status: "conflict", message, incoming }` to
  `backlogOrderResultSchema`, where `incoming` is the trunk revision compared. The
  base is already in the request and the draft stays in the tab, so all three
  inputs remain recoverable. Save no longer returns `incoming`. Slice 4 removes
  that status from the schema once the recovery check stops returning it.
- **Incoming is a Board fact, not a publication result.** The Board derives it
  from the draft's base text and the text it now shows. It locks moves and leaves
  Save and Cancel available, beside any failure or conflict message.
- **Hold the accepted order until the Board catches up.** Record the backlog text
  shown when Save was submitted. After acceptance, release the draft when the shown
  text differs from it. Comparing with the base would drop the order at once when
  the change was already visible. A late older read can release it early and the
  next observation corrects that. Until release, an incoming story appears after
  the drafted ones.
- **A rejected push stays with the developer**, as today. The second fetch reports
  that the branch advanced, and the next Save reconciles with the new tip.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
  The Dashboard requests a workflow operation and the workflow owns Git and
  backlog writes. Follow
  [ADR 0009 — Git branching and integration](../../../docs/adrs/0009-git-branching-and-integration.md),
  so reconcile against freshly fetched remote history and push normally.
- Follow the North Star topics
  [Share one refresh for published Dashboard Git reads](../../NORTH-STAR.md#share-one-refresh-for-published-dashboard-git-reads)
  (the recovery check keeps its existing fresh read),
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  (reconciliation cases call the pure operation with visible inputs),
  [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows) and
  [Plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  (no new E2E journey).
- File sizes at preparation: `product-backlog-combine.mjs` is 263 lines and over
  the limit. Slice 1 moves its order concept (`sharedPlaces`, `sameOrder`,
  `agreedLength`, `reorderedWork`, `mergeOrder`) to
  `product-backlog-order-changes.mjs` and leaves value, identity and work merging
  in place. Its importers are `product-backlog-order.mjs` and
  `product-backlog-merge.mjs`, and the merge suites preserve their behavior.
  `product-backlog-publish.mjs` is 247 lines. Slice 2 puts reconciliation in the
  new module, and moves the blob reading and commit writing out beside it if the
  publisher would exceed 250.

## Decisive premises

Preparation checkout `87c6ed73a`, 2026-12-20, macOS. Scratch edits are reverted.

| Consumer | Observation and result | Remainder |
| --- | --- | --- |
| Source examples through the existing rules (1, 2) | Called `mergeBacklogs` with `mergeBacklog` fixtures. Added D with C taken was recorded as B, A, D, but slice 2 found that it gives B, D, A when D is added last. Taking B, adding D after A and repeating the published move also merged. Removing a moved story was refused. B above A with E above D was **refused**, so the existing rules do not keep independent priority changes. | Slice 1 exists because of the refusal. Slice 2 adds the rule for work added last. A scratch edit of it gave B, A, D and passed the pure merge suites. |
| Extended `mergeOrder` (1) | Applied the pair rule to the real file as a scratch edit. The independent example merged to B, A, C, E, D, and moving one entry to two places stayed refused. `node --test` on the `product-backlog-merge*`, `product-backlog-git-{merge,rebase}*` and `product-backlog-reorder` tests passed 72 of 72. | None. |
| Rule over every order (1, 4) | Ran the rule on all pairs of orders of three, four and five entries. Swapping the sides never changed the answer. The existing accepting cases run before the new rule, so their results are unchanged. B above A with C above B was refused. Merging the draft with its own published result returned that result except in 2 of 304 merges of four entries and 54 of 4,028 of five, all heavy reshuffles, which were refused. | In those cases a lost answer reads as a conflict although the order is published. Nothing is lost and Cancel shows it. Accepted. |
| Publisher on a moved origin (2) | Ran `publishBacklogOrder` against a disposable bare origin. With the backlog changed it returned `incoming` and pushed nothing. With the same bytes at a newer revision it published B, A, C. | No retained test covers the publisher with Git. Slice 2 adds it. |
| Browser use of the merge modules (4) | The recovery check already bundles `product-backlog-place.mjs`, which loads the document, identity, plan and source modules. The modules that `mergeBacklogs` adds import only those and each other, and none imports `node:`. | The bundle itself was not built. The import graph has the same form as the part already in use. |
| Readers of the `incoming` status (2–4) | Searched Dashboard and E2E sources. The readers are `BacklogEditor.tsx`, `backlogOrderRecovery.ts`, the schema in `backlogOrder.ts`, the backend order spec, and the mounted order, save and recovery specs through `backlog-editing.ts`. | None. |

## Ordered slices

### 1. Keep independent priority changes in one backlog merge

Type: Behavior
Status: done

Behavior: Two versions of a backlog move different stories → they are merged,
rebased or reconciled → the result holds both moves. When both versions move one
story to different places, or the moves leave no single order, the merge is
refused as today and the error also carries the disputed identities.

Proof: In `product-backlog-merge-order.test.mjs`, base A–E with B above A and E
above D gives B, A, C, E, D in either branch order. In the refusals test, B above
A with C above B is refused and names its disputed stories, and the existing
refusals keep their text. Split the order module first in the same slice.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/product-backlog-merge*.test.mjs Distribution/tests/support/product-backlog-git-merge*.test.mjs Distribution/tests/support/product-backlog-git-rebase*.test.mjs
```

Result: `BacklogError` carries `disputed`, the identities as the first branch
argument names them, or as the second does when the first lacks them. It is empty
for a clash in direction or other text, so the publisher needs a sentence for that
case. A story both sides moved and agree on is not named. No test lists shipped
modules by name. `shipped-script-imports.test.mjs` covers a new one.

### 2. Publish a draft over a compatible change

Type: Behavior
Status: done

Structure first: extend the shared queue rule so work added last stays last.

Behavior: The backlog on trunk changed after the draft's base → Save → one reorder
commit on the fetched tip holds both changes and every other published byte, and
Save returns its revision. An incompatible change pushes nothing and returns
`conflict` with the named stories and the trunk revision. When trunk already holds
the order, Save accepts without a commit. The Board shows a conflict message and
keeps Save and Cancel.

Interim: an observed incoming change still leaves only Cancel until slice 3. A
lost answer after a reconciled push still reads as incoming until slice 4. Neither
can overwrite or repeat a publication.

Proof: In `product-backlog-merge-order.test.mjs`, B above A with D added last gives
B, A, C, D in either branch order. The Git merge and rebase suites stay green.
Reconciliation cases call the pure operation with the source's examples and
compare the whole text, including an irregular separator. One retained publisher
test uses a disposable bare origin made with `createBareFixtureRemote`. It moves
the backlog after the base and reads origin independently for one new commit, its
parent, the exact file and an untouched peer file. Then a conflicting draft leaves
the origin tip unchanged. In the backend order spec, a conflict reaches the caller
with its message and revision. In the save spec, a conflict keeps the priorities
and both actions.

```sh
npm run --silent lint -- --authored && bash scripts/test.sh Distribution/tests/support/product-backlog-reorder.test.mjs Distribution/tests/support/<new reconcile test> Distribution/tests/support/<new publisher test>
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/server/backlog-order.spec.ts
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation/backlog-save.spec.ts
```

Result: `reconcileReorder(base, identities, current)` in
`product-backlog-reconcile-reorder.mjs` returns `{source, changed}`. It throws
`ReorderConflict`, whose `message` is already the developer's sentence and whose
`cause` is the merge's refusal. A plain `BacklogError` is a malformed request and
stays `failed`. Trunk without a backlog file is `failed`.

### 3. Save from the Board while a change is incoming

Type: Behavior
Status: done

Behavior: A draft is open and the published backlog changes → the Board shows
**Edited · Incoming changes**, locks moves, and offers Save and Cancel → Save sends
the original base and order once. On acceptance the edit ends and the order stays
until the Board shows the published result. On a conflict or failure the warning,
message and draft remain, and Save can be tried again. Cancel shows the newest
Backlog.

Proof: In the mounted save spec, supply the incoming Board with D added and C
taken, then Save. Expect one request with the base revision and base order.
Accept it, expect the edit to end with B above A still shown, then supply the
published Board and expect B, A, D and enabled moves. Cover the published Board
arriving before the answer. After a conflict, supply a further change and expect a
second Save to send the same intent. Replace the case that leaves only Cancel and
update the order spec's stale-edit case, keeping the locked moves and Cancel.
Check the controls at the narrow and zoomed sizes with a conflict message.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation/backlog-order.spec.ts dashboard/frontend-tests/navigation/backlog-save.spec.ts dashboard/frontend-tests/navigation/backlog-recovery.spec.ts
```

Result: `backlogDraft.ts` holds the draft's rules. Incoming is derived, so it clears
when the Board shows the base again. The accepted order is also released when the
Board already shows the reconciled result, since no later change is then due. Only
the recovery check still produces the `incoming` status. A production Vite build
bundles the reconcile module.

### 4. Confirm a reconciled Save after a lost answer

Type: Behavior
Status: done

Behavior: Save's answer is lost → the Board checks fresh origin → if origin holds
the draft's moves, with or without other changes, the edit ends. If it does not and
the versions agree, Save is offered again. If they disagree, the conflict is shown.
An unavailable check stays unconfirmed. No check publishes.

Proof: In the mounted recovery spec, answer the fresh read with the reconciled text
(B, A, D and C taken) and expect the edit to end with one publication. Answer with
the incoming text alone and expect Save to be offered. Answer with C above B and
expect the conflict. Replace the case where the intended priorities with a file-only
change leave only Cancel, since that now confirms the Save. Remove the `incoming`
status and search for its remaining readers.

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/navigation/backlog-recovery.spec.ts dashboard/frontend-tests/navigation/backlog-save.spec.ts
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- dashboard/backend-tests/server/backlog-order.spec.ts
```

## Execution complete

Product advice: no change. The next story, SEED-386#resolve-a-backlog-reorder-conflict-in-a-session, now has the conflict result it waits for and keeps its place.

## Story obligations

### G1. Disputed identities are unasserted for title, link and plan clashes
Reported: slice 1 — "`disputed` is not asserted for title, link or plan clashes, or for a removal against a changed entry."
Story clause: "The draft contributes only its priority moves."
Disposition: no user cost "The draft contributes only its priority moves.": the draft is the base with a new order, so Save cannot meet a title, link or plan clash, and the removal it can meet is asserted.

### G2. No Git adapter test holds independent moves
Reported: slice 1 — "No Git merge or rebase test holds independent moves."
Story clause: "agents' backlog merges and rebases gain it too"
Disposition: proved by slice 1: both adapters call the same `mergeBacklogs`, whose order test holds the independent moves in either branch order, and the adapter suites pass.

### G3. An observed incoming change still leaves only Cancel
Reported: slice 2 — "An observed incoming change still leaves only Cancel, including after a conflict, until slice 3."
Story clause: "offer Save as well as Cancel"
Disposition: proved by slice 3: `backlog-incoming.spec.ts`, "after a conflict a further change keeps the draft and Save sends the same intent", and `backlog-order.spec.ts`, "incoming membership leaves C only in Taken and locks moves until Cancel".

### G4. A lost answer after a reconciled push reads as incoming
Reported: slice 2 — "A lost answer after a reconciled push still reads as incoming until slice 4."
Story clause: "answer is checked against origin under the same rules before another Save"
Disposition: proved by slice 4: `backlog-recovery.spec.ts`, "origin holding the draft's moves with $change confirms the Save", "fresh origin holding $held permits only an explicit retry" and "fresh origin with C above B shows the conflict and keeps Save and Cancel".

### G5. The conflict message is unchecked at narrow width
Reported: slice 2 — "The conflict message at narrow width, which slice 3 covers."
Story clause: "Save and Cancel stay available."
Disposition: proved by slice 3: `backlog-incoming.spec.ts`, "a conflict message beside the warning reads whole above stories on small screens".

### G6. The rejected-push sentence is unasserted when the backlog also changed
Reported: slice 2 — "It now says the branch advanced even if the backlog changed."
Story clause: "automatic retry after a lost"
Disposition: no user cost "a compatible change never costs a fresh edit": the sentence is true in both cases, nothing is published, the draft stays and the next Save reconciles with the new tip.

### G7. An order that does not fit its own base is unasserted in the recovery check
Reported: slice 4 — "No test covers a plain `BacklogError` (an order that does not fit its own base) staying unconfirmed."
Story clause: "checked against origin under the same rules before another Save"
Disposition: no user cost "checked against origin under the same rules before another Save": the Board builds every order from the stories of its own base, so this input cannot arise there, and the check treats it as unconfirmed.

## Verification and delivery

Story Branch Mode. No drag simulation, new E2E journey or live GitHub write. Follow
[AGENTS.md](../../../AGENTS.md) for MakeMe and page-object selection and the
delegated lint prefix. The focused commands above are the local gates. Long macOS
checks run on a fully awake machine on AC power under `caffeinate -s -i`. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure.

## Preparation review

Slice-plan refinement was not needed. Four slices each hold one outcome and proof
loop over one reconciliation rule. This review found no remaining slice-specific
concern. The named interim behavior is replaced by slices 3 and 4.
