# Record default-checkout closes under their own session

**Source:** [Record default-checkout closes under their own session](../../seeds/SEED-418-review-published-session-changes.md#record-default-checkout-closes-under-their-own-session)
**Identity:** SEED-418#record-default-checkout-closes-under-their-own-session

## Goal and scope

Every Dashboard session that lands from the default checkout publishes its
record under its own launch and story. Story Wrap Up closes an admitted
session's evidence in the borrowed checkout once that session's record is
published. A Dough Land close never takes its identity from native evidence
whose record is already on the fetched target. A follow-up launch that works
on the default branch without branch entry or a landing context closes under
its own launch reference and Done story. A close that cannot name its session
stops before it publishes work and says why.

Excluded: writing a landing context for default-checkout launches without
branch entry, repairing evidence left open before this change, and closing
evidence that belongs to another session.

## Current decisions

- The follow-up close is named by the launch reference the Dashboard already
  gives the session in its reporting command (`--reference`). Dough Land's
  [session close](../../../Distribution/src/skills/dough-land/references/publish-reviewed-checkout.md#publish-a-session-close)
  passes it as `session.sessionId` when no landing context names the session.
  `closeTarget` in
  [session-close-identity.mjs](../../../Distribution/src/skills/dough-execute-plan/scripts/session-close-identity.mjs)
  already lets that retained id win over native evidence. The Dashboard keeps
  writing landing contexts only for established workspaces and branch entry.
- Story Wrap Up closes the borrowed checkout's evidence through the existing
  `closeNativeSession`. That function closes only evidence that names the same
  session and is still open, so another launch's open evidence in the same
  checkout stays open. Native evidence writers serialize their read and update
  so this holds when another launch lands during the close. Run it after
  `publishClosureRecord` reports `published`, including on a rerun, in
  [trunk-closure.mjs](../../../Distribution/src/skills/dough-story-wrap-up/scripts/trunk-closure.mjs).
  Use the claim's sealed `closedAt`. HEAD, index, and working-tree edits in
  the borrowed checkout stay untouched; the evidence lives under the Git
  directory.
- The native fallback in `closeTarget` reads the fetched target before it
  binds. Evidence whose record path exists there names no session. The close
  then refuses as `session-identity-missing`. Its error names the
  already-published session as the reason, before any work push. The
  publication and resume guards make the same check against each fetched
  push target, including a new target fetched after a rejection.

## Decisive premises and preparation observations

Observed on 2026-12-04 in the owned workspace at `65fc077f2`, with
`npm ci` dependencies. Every scratch edit was reverted and the scratch test
file was deleted.

| Consuming operation | Observation and result |
| --- | --- |
| Wrap-up of an admitted session that landed native work leaves the borrowed checkout's evidence open (example 1). | A scratch log after `finishAdmittedClaim` in "a launch noted as sharing its checkout publishes its landed range as uncertain" ran with `env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- sessions/admitted-session-shared-checkout-completion`. The run passed four cases. `readSessionEvidence(origin.project)` named the published launch reference, with one range and no `closedAt`. The no-change spec's borrowed checkout held no evidence, so the landed-work fixture is the proof home. |
| A close given the launch reference as `session.sessionId`, with no landing context, beside another session's open evidence (example 2). | A scratch `node --test` case used `landed()` from `session-close-test-fixtures.mjs`. The case put open evidence for another UUID and its record on trunk, then closed with `{ sessionId: <follow-up UUID> }`. Work was accepted, and the record was `published` under the follow-up UUID with `story` set to the closing story and one range. The API supports the guidance as written. |
| A close with no session id beside open evidence whose record is on trunk (example 3). | Same fixture without `sessionId`: the close published the work (trunk moved) and then answered `session-record-conflict`. This reproduces the incident's second refusal. The new refusal must stop before the push. |

Independent review of slice 1 reproduced an overlapping acceptance with the
real `closeNativeSession` and `recordAcceptedIncrement`: the second launch
wrote its open evidence between the earlier close's read and replacement, and
the earlier close overwrote it. Slice 1 now owns serialization of writes to
this per-worktree evidence. The existing slice clock's per-file lock and
atomic replacement supply the local mechanism. The Dashboard's asynchronous
machine JSON lock belongs to its server and is outside the installed workflow.

## Outside-in proof ownership

| Promise | Slice | Observable proof |
| --- | --- | --- |
| After wrap-up publishes an admitted session's record, the borrowed checkout keeps no open evidence for it, and another launch's open evidence stays open. | 1 | Backend wrap-up through the installed children. Discriminating: today the borrowed evidence has no `closedAt`. |
| A close never binds to evidence whose record is already on the fetched target. It stops before publishing work and says why. | 2 | Distribution close test: target unchanged, `session-identity-missing`, error names the stale session. Discriminating: today the work is published. |
| A follow-up launch without a landing context records its own launch and Done story. | 3 | Distribution close test with the launch reference as `session.sessionId` beside stale open evidence, plus the Dough Land guidance edit. |

## Ordered slices

### 1. Wrap-up closes the borrowed checkout's session evidence
Type: Behavior
Status: done
Proof: In
`dashboard/backend-tests/sessions/admitted-session-shared-checkout-completion.spec.ts`,
assert after `finishAdmittedClaim` that `readSessionEvidence(origin.project)`
carries the published record's `closedAt` for that reference. In the
two-launch case, assert that the later launch's evidence in the same checkout
stays open after the earlier launch's wrap-up. Exercise the local writer
overlap and retain the clock's checks when sharing its file mechanism. Also run
`e2e/sessions/admitted-session-completion.spec.ts`, which keeps the borrowed
HEAD, index, and edits unchanged.

Behavior: An admitted session landed native work from the default checkout
and is finished by Story Wrap Up from its claim worktree. Its record
publishes, and the default checkout's evidence for that session is closed at
the record's close time.

Accepted proof: 20 Distribution files passed, including native writers, the
slice clock, Land, and wrap-up. The overlap test failed against the original
runtime because the earlier close replaced the later launch's evidence. It
passed with serialized writes, and the stale lock recovery case passed.
Dashboard backend passed 5 tests and the Playwright journey passed 1. It
verified preservation of the borrowed HEAD, index, and edits. The independent
review found no further refactoring. Local Distribution checks use Homebrew
Bash on this Mac.

### 2. A close refuses native evidence that is already published
Type: Behavior
Status: done
Proof: Add a case to
`Distribution/tests/skills/dough-land/session-record-publication.test.mjs`.
The repository's trunk holds the stale session's record. The Land checkout
holds that session's open evidence for the same story and no session id.
Expect `work.status` `session-identity-missing`, an error naming the stale
UUID, `record.status` `not-published`, and an unchanged target. Run the
`dough-land` session-close and record suites and the `dough-story-wrap-up`
session-record suites, because `closeTarget` gains a fetch.

Behavior: Given a default checkout whose open native evidence belongs to a
session already published on trunk, a Dough Land close with no other identity
stops before pushing and says that evidence belongs to that published
session.

Accepted proof: The Land and Wrap Up record suites passed. They verified
refusal against a remote record absent from the old tracking ref, and
refusal before a retry push when a competing publication advanced the target.
The stalled-fetch case preserved the existing publish receipt and resume
error. The independent refactor shared the timeout receipt constructor and
verified the execution publication and transport consumers.

### 3. A follow-up close names its own launch without a landing context
Type: Behavior
Status: done
Proof: Add a case to the same Distribution file. With stale evidence for
another session open in the Land checkout and its record on trunk, close with
`session: { workflow: "ad-hoc", story: <Done story>, sessionId: <launch reference> }`
and no landing context. The record must be `published` under the launch
reference with the Done story and the close's range. Edit
`Distribution/src/skills/dough-land/references/publish-reviewed-checkout.md`
under [author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md).
Leave the installed copies unchanged.

Behavior: A follow-up launch on a Done story works on `main` in the default
checkout and lands through Dough Land with only its reporting context. Its
record names that launch's reference and the Done story.

Accepted proof: The nine selected Distribution files passed. With no landing
context, the shared Land API published the follow-up reference with its Done
story and exact accepted range, while the prior record remained intact.
Review traced the shared Dough Land instructions from the reporting argument
through publication and resume. The independent pass left the proof intact.

## Verification and delivery

- Execution uses Story Branch Mode in the established checkout on
  `codex/record-default-checkout-closes-under-their-own-s`, with claim
  `91a9196df42377e9aa5c021973f5931daa475987` accepted on `origin/main` and
  published to the execution branch. Its GitHub Actions `ci.yml` observer for
  that branch is the Codex stream `seed-418-close-1669177c` at
  `/tmp/dough-ci-501/watch-L3XPNq` (PID 62580).

- Apply the shared [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
  to every failure and carry it by link into every delegation and repair
  handoff. Apply [MakeMe](../../../.agents/skills/dough-makeme/SKILL.md)
  before editing tests, and
  [page-object selection](../../../.agents/skills/dough-page-objects/SKILL.md)
  only if the E2E journey changes. Keep default test timeouts.
- Local gate on a fully awake Mac on AC power, under `caffeinate -s -i`:
  `npm run --silent lint -- --authored && env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES <runner>`.
  For slice 1, the runner is
  `npm run --silent test:dashboard:backend -- sessions/admitted-session` and
  `npm run --silent test:e2e -- e2e/sessions/admitted-session-completion.spec.ts --workers=1`.
  For slices 2 and 3, it is `bash scripts/test.sh` with the
  `Distribution/tests/skills/dough-land/session-*.test.mjs` and
  `Distribution/tests/skills/dough-story-wrap-up/*session-record*.test.mjs`
  files. Apply the project
  [post-change refactor](../../../.agents/skills/dough-post-change-refactor/SKILL.md)
  and delivery gates for each slice.

## Plan review

Slice-plan refinement was unnecessary. Each slice owns one seed example, a
separate code path, and a discriminating proof, and each slice fits the time
limit. This review found no remaining slice-specific concern.

## Execution complete

Product advice: no change. The three published slices satisfy the selected
examples. Existing browser and backend boundaries cover the borrowed
checkout journey, and the Distribution cases discriminate identity and push
decisions without another browser journey. The Dough Land guidance uses the
existing publication API. No additional product work is needed for this story.

