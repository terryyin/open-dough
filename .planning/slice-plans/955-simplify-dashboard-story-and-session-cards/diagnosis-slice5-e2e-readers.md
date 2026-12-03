# Diagnosis: slice 5 e2e readers after completed-card Session details removal

Started at slice 5's limit (15 active minutes) with the slice's unfinished
attempt-owned changes parked in the checkout (uncommitted on HEAD
204d5831; `git status` lists them). They are the suspect: slice 5 removed
Session details from completed cards and retargeted e2e readers.

## Failure signatures (run s5b-e2e-9, load 2.7–7.8; same in s5b-e2e-8 at ≈3.4)

1. `e2e/sessions/session-workspace-retirement.spec.ts:47` —
   `readFinalReportControl(entry).click()` times out. Cause unknown;
   `readFinalReportControl` is a direct control, not inside details.
2. `e2e/launches/agent-launch-codex-observation.spec.ts:40` (line 199) —
   `entry(await shownDoneSessionEntriesOf(page, notRefinedStory), "done")`
   finds no element. Cause unknown.
3. `e2e/sessions/agent-launch-retained-history.spec.ts:137` — known: still
   opens/counts the completed card's Session details; retarget its
   retained-history read through Follow up (as the frontend spec does).

Attribution: all three pass at HEAD 204d5831 per slice 4's accepted e2e
proof; the parked slice 5 changes touch the readers involved.

Evidence: `$(git rev-parse --git-path open-dough/evidence)/s5b-e2e-*`
(logs, run records, load, failing lists); reports slice-5-report.md and
slice-5-report-b.md.

## Rounds

### Round 1 — working notes

Artifacts of s5b-e2e-8/9 failures copied to
`$(git rev-parse --git-path open-dough/evidence)/diag-r1-63039/`.

H1 (failures 1 and 2): both readers find the completed entry by its session
id as visible text (`.filter({ hasText: native.threadId })`;
`filter({ has: code:text-is("done") })`). The id lived in the completed
card's Session details, which slice 5 removed, so no entry matches. The
entry still carries `data-shows-session="codex:<id>"`. Experiment: look the
entries up through `data-shows-session` and run each spec once (stopping
count 1 each; a pass confirms only with the before-fix failure already
recorded in s5b-e2e-8/9).

H3 (failure 3, known): retarget through the entry's Follow up, which reads
the retained session on open; the e2e Claude session must have exited
(`done-exited`) so the card offers Follow up instead of a terminal. Run once
(stopping count 1).

Result diag-r1-a (single run, the three specs): all pass (exit 0) after
the fixes; s5b-e2e-8/9 are the before-fix failing reproductions.

Full-set batch diag-r1-full: hypothesis — with the readers retargeted, the
s5b-e2e-2 spec set passes at --workers 4 (including
recently-done-sessions-review-cue-ad-hoc, whose s5b-e2e-9 failure used the
pre-retarget `sessionReview(card, title)`). Stopping count 1 run; any
failure is diagnosed, not rerun.

Result diag-r1-full (load 2.7 → 6.4, --workers 4, 330 s): one failure,
agent-launch-retained-history.spec.ts:136 timed out waiting for Follow up;
the entry read Done but offered Open terminal (artifacts in
`diag-r1-full-results/`). Every other spec in the set passed, including the
retirement, codex-observation and review-cue-ad-hoc specs.

H4: `done-exited` keeps the Claude session listed (no `status`), which the
server answers as available (`hosts/claude/runtime.ts`: only an omitted
session is unavailable), so `attachOpens` holds and Follow up is withheld.
Its isolated pass in diag-r1-a is unexplained by this and is not taken as
evidence. Fix: `forgotten` (omitted from the listing), matching the
frontend spec's `unavailable()` state. Batch diag-r1-c: the spec alone with
--repeat-each 5 --workers 4; stopping count that one batch (any failure
stops for diagnosis).

Result diag-r1-c (load 4.6 → 3.4): 5/5 repeats pass. Full-set batch
diag-r1-full2: hypothesis — the s5b-e2e-2 set now passes at --workers 4;
stopping count 1 run.

Result diag-r1-full2 (load 3.2 → 8.6, --workers 4, 340 s): exit 0, no
failures.

### Round 1

- Hypotheses: H1 confirmed for failures 1 and 2 — readers matched the
  completed entry by its session id as visible text, which lived only in
  the removed Session details; the before-fix failures are s5b-e2e-8/9 and
  the after-fix passes diag-r1-a and diag-r1-full2. H3 (failure 3) applied;
  H4 confirmed: `done-exited` keeps a Claude session listed and so
  available, withholding Follow up (diag-r1-full failure, entry showed Open
  terminal); omitting it (`forgotten`) makes it unavailable.
- Fixes (parked slice 5 tree plus these):
  - `e2e/sessions/session-workspace-retirement.spec.ts`: the Done card's
    entry through `sessionEntryShowing(recent, "codex:<threadId>")`.
  - `e2e/sessions/agent-launch-codex-observation.spec.ts`: the spec's
    `entry` helper matches `data-shows-session="codex:<id>"`.
  - `e2e/sessions/agent-launch-retained-history.spec.ts`: reads the retained
    session through the entry's Follow up (open, Escape, reopen), the
    session omitted from the Claude listing.
  - `dashboard/test-support/sessionEntryAccess.ts`: `followUpControl`.
- Runs: diag-r1-a (three specs, pass), diag-r1-full (one failure, H4),
  diag-r1-c (retained-history ×5 at 4 workers, pass), diag-r1-full2 (full
  s5b-e2e-2 set at 4 workers, pass). Logs, run records, loads under the
  evidence dir as `diag-r1-*`.
- Unexplained: retained-history with `done-exited` passed once alone
  (diag-r1-a); moot after the fix, not investigated.
- Leading hypothesis: none open; all three causes resolved. Next: the slice
  resumes with these fixes (split-from restart of slice 5's clock).
- Clock: round 1, cumulativeMinutes 3.9.
