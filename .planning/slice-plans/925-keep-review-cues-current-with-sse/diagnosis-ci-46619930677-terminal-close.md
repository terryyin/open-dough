# Diagnosis ci-46619930677-terminal-close

## Signature

`e2e/terminals/agent-terminal-submit-and-close.spec.ts:59`, step "And the
terminal closes as Close" (spec line 158-159): `SessionTerminalScreen.expectClosed`
(`dashboard/test-support/terminalScreen.ts:95`) received 1 panel for 5 s.

## CI refs

Run 46619930677 attempt 1, job "e2e / shard 4/6" (142546678066), step 15.
Artifact `e2e-failure-output-4` (trace.zip, report.txt). The job's
"Cache Playwright Chromium" timeout only delayed setup (fallback install); the
test ran normally afterwards.

## Attribution

Base-present. This story's diff (d95f1ae4b..a1ae4f930) touches neither the
terminal, `dashboard/src/agentLaunches.ts`, nor
`dashboard/server/machineSessionObservation.ts` / `sharedObservation.ts`.

## Trace timeline (CI, monotonic s)

- 220.008-220.135 machine-sessions read (`__agent-launch`) shows Ready for review (seen 220.24).
- 220.246 Command+Enter pressed; Command+Enter's reread `__agent-launch` at 220.268, answered 220.416.
- 220.272 test sets the listing to `working` (after the reread was already asked).
- No further `__agent-launch` read; next poll is 15 s, confirmation bound 8 s; panel stays.

## Hypotheses

- H1 (leading): the submit-and-close reread (`rereadSessions`) is an ordinary,
  non-fresh ask; the shared machine-sessions observation answers it from an
  observation settled under 1 s earlier (or running), which predates the Enter
  and the listing's change. Nothing reads again within the confirmation bound.
  The spec additionally changes the listing only after the press, so even a
  fresh observation could list before the change.
  Experiment: change the listing to `working` before the press (page still
  holds review); expect a deterministic failure with the current product
  (reused observation), and a pass once the reread asks fresh.

## Experiments and results (round 1)

Evidence dir `EV=/Users/terryyin/git/open-dough/.git/worktrees/keep-review-cues-current-with-sse/open-dough/evidence`.
Local macOS, 1 Playwright worker per run, other worktrees' work running.

1. `ci1-red` (load 7.2): spec reordered (listing `working` before the press),
   product unchanged, `--repeat-each=5`: 5/5 passed. Prediction "reused
   observation fails deterministically" not met locally: the reuse window was
   not hit at local timing. H1's reuse part stays reasoned from the CI timeline
   only (reread 0.13 s after a settled observation, inside the 1 s reuse).
2. `ci1-redhold` (load 9.9): TEMPORARY edit (restored) - original order, with the
   `working` change held until the Command+Enter reread's `/__agent-launch`
   response arrived: 1/1 failed with the CI signature (toHaveCount 0, received 1,
   at the close step). Proves: once the confirmation reread has observed before
   the listing changes, nothing closes the panel. The spec's order allowed that.
3. Repair: spec changes the listing before the press (the page still holds
   review, so Command+Enter proceeds); `rereadSessions` now asks fresh, so the
   confirmation read is answered only by an observation begun after the
   Enter's ask. `ci1-repair` (load 9.7-10.2) `--repeat-each=20`: 20/20 passed.
4. `ci1-terminals` (load 9.0-7.9): `e2e/terminals/` 38/38 passed.

## Leading hypothesis (confirmed for the spec order)

Spec race: "the session starts working" ran after Command+Enter, so the one
confirmation reread could observe before it (CI: reread asked 220.268, listing
changed 220.272-220.375). Product contributing cause: the reread was not fresh
and could be answered by an observation settled up to 1 s before the Enter.

## Temporary diagnostic edits

`ci1-redhold` edit of the spec, restored from
`/Users/terryyin/.claude/jobs/28d64c61/tmp/submit-close.repaired.ts` (the repair
version). No other temporary edits.

## Unrelated

None found.

## Clock

Round 1, cumulative about 5 active minutes at return.
