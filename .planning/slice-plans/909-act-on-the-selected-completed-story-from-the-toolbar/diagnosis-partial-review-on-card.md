# Diagnosis: partial-review-on-card

Round 1 confirmed the cause and paused inside its limit. Identity `SEED-416#act-on-the-selected-completed-story-from-the-toolbar`, diagnosis `partial-review-on-card`. Clock `pause`: round 1 of 3, this round 3.7 active minutes, cumulative 3.7, state paused, overrun false.

## Failures

CI run 46385454670 attempt 1, SHA `c1b3ac74380b0978e1a1ab5dee07cee594914b0e`. https://github.com/terryyin/open-dough/actions/runs/46385454670

| Signature | Reproduction |
| --- | --- |
| e2e shard 6/6, job 141734523980. `e2e/sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts:159` timed out waiting for `Partially reviewed` in article `Story A`'s Story actions. Session review controls were found. | Reproduced. Same line, same locator, element not found. Story A's accessibility tree has the session controls and no Story actions group. |
| dashboard-frontend job 141734523903. Inventory gap: the kept excerpt named no test. The job says 4 files failed, 6 tests failed, 1004 passed. | Reproduced. The job log names the six tests below. All six failed locally for the recorded reason. 1 of 1 each. |

The six dashboard-frontend tests:

1. `dashboard/frontend-tests/stories/recently-done-review-appearance-mount.spec.ts:107` light. Line 119 cannot find `Partially reviewed` on `Review A`.
2. Same file, dark appearance. Same miss at line 119.
3. `dashboard/frontend-tests/stories/recently-done-review-state-mount.spec.ts:139`. Line 151 cannot find `Partially reviewed` on `Review A`.
4. `dashboard/frontend-tests/stories/recently-done-session-review-mount.spec.ts:93`. Line 101 cannot find `Partially reviewed` on `Explain the CI pause`.
5. Same file at line 128. This is the kept trace: card `Explain the CI pause`, click the first session's Reviewed, then Unreview, then Mark as reviewed on that session, Reviewed on the second, and `Partially reviewed` in Story actions. Line 137. The failure screenshot shows those session controls and no story fact.
6. `dashboard/frontend-tests/navigation/board-height.spec.ts:72`. Line 103: the end of done card 10 is `1163.75`, which is not greater than the board's scroll height plus 48. Locally that threshold was `1346`. In CI it was `1508`. The card end matches; the inspection's purpose wraps taller in CI.

## Conditions

Host: this Mac, 16 cores, on AC. Load before the run about 2.3 / 2.2 / 2.2. Dashboard frontend uses the frontend runner's local default of 2 workers. End-to-end used `--workers=1`. Default timeouts. No other repair writer. The tree was clean at `c1b3ac743` before the repair.

## Attribution

`7b5e239e1` moved Notes and Follow up off the done card and added `.story-card-quiet-actions:not(:has(button)) { display: none }` against that merge's first parent. `StoryReviewPartial` is a span (`.story-review-state-partial`), not a button. This story's commits include that card. HEAD `c1b3ac743` does not change the rule further.

## Hypothesis 1

Stopping count: 1. Result: reproduced, then confirmed by the fix.

The quiet-actions rule hides a done card's Story actions whenever that group contains no button. After Notes and Follow up left the card, the group holds only `StoryReviewPartial`. A partially reviewed story then has a span and no button, so the group is hidden. A card with no story action has an empty group and stays hidden. Hiding that empty group shortens every done card, which is the board-height miss. The whole-story review button stays on the toolbar.

Reproduction, each command prefixed with `npm run --silent lint -- --authored &&` and run under `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR` through the diagnosis clock. Lint found nothing.

- `npm run test:dashboard:frontend -- --reporter=line recently-done-review-state-mount.spec.ts recently-done-review-appearance-mount.spec.ts recently-done-session-review-mount.spec.ts` — exit 1. 5 failed, 11 passed. Log `/tmp/partial-review-frontend.log`.
- `npm run test:e2e -- --workers=1 --reporter=line sessions/recently-done-sessions-review-cue-ad-hoc.spec.ts` — exit 1. Line 159. Log `/tmp/partial-review-e2e.log`.
- `npm run test:dashboard:frontend -- --reporter=line navigation/board-height.spec.ts` — exit 1. `1163.75` is not greater than `1346`. The other two tests in the file passed. Log `/tmp/partial-review-board-height.log`.

The repair shows the group when it contains `.story-review-state-partial`, and still hides a group with neither a button nor that fact.

- Same mounted command — exit 0. 16 passed. Log `/tmp/partial-review-frontend-fix.log`.
- Same end-to-end command — exit 0. 1 passed (6.9s). Log `/tmp/partial-review-e2e-fix.log`.
- Same board-height command — exit 1. Still `1163.75` against `1346`. Log `/tmp/partial-review-board-height-fix.log`.

## Hypothesis 2

Stopping count: 1. Result: confirmed.

The board-height miss stays after the story fact is visible, because an empty group stays hidden and ten done cards are shorter than this purpose. The inspection test is about the purpose and the Board's length. Compare the tenth hidden card with the Board's length from before the purpose opened. That still fails if the hidden cards collapse.

- `npm run test:dashboard:frontend -- --reporter=line navigation/board-height.spec.ts && npm run typecheck:dashboard` — exit 0. 3 passed, including the inspection test. `tsc --build dashboard/tsconfig.json` printed no error. Log `/tmp/partial-review-board-height-repair.log`.

No page object changed, so `npx tsc --noEmit -p e2e` was not run.

## Ruled out

- The span not being rendered. The session pair was already one Reviewed and one Mark as reviewed, and the same tests found `Partially reviewed` once the group could contain that span.
- The board-height miss being cured by showing the story fact. Empty cards have no such span, and the same `1163.75` against `1346` remained.

## Parked changes in the tested tree

- `dashboard/src/story-card-scan.css`: the quiet-actions group stays visible when it holds the Partially reviewed fact.
- `dashboard/frontend-tests/navigation/board-height.spec.ts`: the tenth hidden card is compared with the Board's length from before the purpose opened.
- This record.

No temporary diagnostic edits.

## Unrelated defects

None.

## Leading hypothesis

Confirmed. A partially reviewed story's Story actions hold only a span, and the rule that hides a group with no button was hiding that fact. An empty group stays hidden. Ten such cards can be shorter than a long inspection, so the inspection test no longer asks them to outgrow the purpose.
