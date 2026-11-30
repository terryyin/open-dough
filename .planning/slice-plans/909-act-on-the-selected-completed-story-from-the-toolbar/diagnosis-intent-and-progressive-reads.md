# Diagnosis: intent-and-progressive-reads

Round 2 confirmed the cause and paused inside its limit. Identity `SEED-416#act-on-the-selected-completed-story-from-the-toolbar`, diagnosis `intent-and-progressive-reads`. Clock `pause`: round 2 of 3, this round 9.6 active minutes, cumulative 25.4, state paused, overrun false. Round 1 had stopped at its limit (15.8 cumulative, overrun true).

## Failures

| Signature | Reproduction |
| --- | --- |
| dashboard-frontend `intent-story-coverage.spec.ts` ~132. Run 46377732224 job 141709134520, and runs 46369000158, 46370073250, 46375113971. | Reproduced. The Intent coverage region showed the saved report and had no `Reading done story…` status. |
| e2e reset `recently-done-progressive-reset.spec.ts:191`, `recordsAsked` slice `[]` instead of the first ten. | Reproduced as the CI signature before the repair. After dropping settled details on project change, this test passed. |
| e2e navigation `recently-done-progressive-navigation.spec.ts:196`. | Reproduced after the cache drop, with a narrower result: the return asks for the first ten plus `.planning/done/SEED-227_progressive-27.json`. |
| e2e cursor `recently-done-progressive-navigation-cursor.spec.ts:67` and sidebar `recently-done-sessions-sidebar-navigation.spec.ts:69`. Pending article `SEED-227#progressive-27` not visible. | Reproduced. The error snapshot shows that article already titled `Finish progressive story 27`, while entries 11–26 still say `Reading done story…`. |
| e2e navigation `recently-done-progressive-navigation.spec.ts:171` and refresh `recently-done-progressive-refresh.spec.ts:160`. | Not isolated before the repair. Both passed in the repair proof run. |
| e2e shard 1, run 46377732224 only: `Timed out waiting 437.533s for the test suite to run` and the same for teardown. No named test. Specs are `e2e/launches/agent-*` and `e2e/configuration/**`. | Not reproduced locally. Accounted from the job log and `e2e-times-1` artifact. |

## Conditions

Host: this Mac, 16 cores, AC. Load at the Intent reproduction about 2.3 / 2.6 / 3.5, and about 2.1 / 2.4 / 3.2 before the end-to-end run. Round 2 started near 2.0 / 2.0 / 2.5 and ended near 4.2 / 2.8 / 2.6. Intent uses the frontend runner. End-to-end used `--workers=1`. No other repair writer.

## Attribution

The signatures start at `62fa9d077` (projection lift) and remain through `56642c255`. `useRecentlyDone` / `useDoneDetails` moved into `useBoardProjection`, which `ConfiguredDashboardContent` keeps mounted while `clear()` drops published work. `selectedOffPage` was added later, in `56642c255`. This story's changes touch the failing read path.

## Hypothesis 1

Stopping count: 1. Result: reproduced.

One mounted run of `intent-story-coverage.spec.ts` failed as in CI. Intent's effect asks before the parent Board read, so the spec's first `mockImplementationOnce` completed Intent's read and the coverage showed the saved report. Log `/tmp/intent-coverage-proof.log`, exit 1.

## Hypothesis 2

Stopping count: 1. Result: partial.

`useDoneDetails` forgets settled records when the source changes, on that render. The Intent spec holds every body read until it rejects them, so coverage waits on Intent's in-flight read whichever reader asks first.

Intent spec then passed: 4 passed, exit 0, log `/tmp/intent-coverage-repair.log`.

The five named end-to-end files, `--workers=1`, exit 1, log `/tmp/progressive-e2e-repair.log`: 11 passed, 3 failed.

Passed, including former CI signatures: reset at line 191, refresh at line 160, navigation at line 171.

Still failing:

- navigation line 196 received the first ten paths plus `SEED-227_progressive-27.json`
- cursor line 67 and sidebar line 69: `showsPendingDestination` did not find article `SEED-227#progressive-27`. The sidebar error context shows that card already named `Finish progressive story 27`, with entries 11–26 still reading.

## Ruled out

- Intent coverage failing because the body read never happens. The region rendered the saved report.
- The reset signature still being an empty read list after the source change drops `known`. That test passed.
- Shard 1 being one of the progressive Done assertions. Its specs are launches and configuration. 87 of 88 specs have times in artifact `e2e-times-1` (sum 1675.7s, longest 66.5s). The unrecorded spec is `launches/agent-launch-unconfirmed-input.spec.ts`. Playwright's quiet reporter prints nothing until a failure, and the 450s suite deadline (`browser-test-group.yml`) left 437.533s, which is the global timeout that fired. The three earlier runs finished shard 1. This run is the deadline cutting off that last unrecorded spec, not a named assertion and not evidence the spec passed.

## Parked changes in the tested tree

- `dashboard/src/doneDetails.ts`: drop settled details when `source.id` changes, during render.
- `dashboard/frontend-tests/intent/intent-story-coverage.spec.ts`: hold every body read until the failure is injected, then let Retry use the real reader.
- `dashboard/src/recentlyDoneRange.ts`: Show latest 10 marks the page collapsed. A project return stays a fresh window.
- `dashboard/src/recentlyDoneView.ts`: the off-page selected record joins the one body read only after that collapse, and only once a pending destination is already inside the shown prefix.
- This record.

No temporary diagnostic edits left in product code.

## Leading hypothesis

Confirmed. `selectedOffPage` was joining the still-selected story to every short window. Round 1's reproduction is the confirmation: the project return asked for the first ten plus `SEED-227`, and the pending destination took its title while entries 11–26 were still reading. Round 2 includes that record only after Show latest 10 collapses the page, and only once a pending destination is already inside the shown prefix. The same three specs then passed, and Show latest 10 still keeps toolbar Follow up for the older selected story in that one read.

## Hypothesis 3

Stopping count: 1. Result: confirmed.

`selectedOffPage` joins the body read whenever the selected record is outside the shown prefix. On a project-return window that adds `SEED-227` to the first ten. Before a pending destination extends the prefix, that record is read without the held story, so its card takes the title while entries 11–26 are still reading. Include it only after Show latest 10 collapses the page, and only once any pending destination is already inside the shown prefix.

Round 2 proof, load about 2 to 4, `--workers=1`, default timeouts. Each command was prefixed with `npm run --silent lint -- --authored &&` and run under `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR` through the diagnosis clock. Lint found nothing.

- `npm run test:e2e -- --workers=1 --reporter=line stories/recently-done-progressive-navigation.spec.ts stories/recently-done-progressive-navigation-cursor.spec.ts sessions/recently-done-sessions-sidebar-navigation.spec.ts` — exit 0. 9 passed (28.7s), including navigation line 196, cursor line 67, and sidebar line 69. Log `/tmp/progressive-round2-e2e.log`.
- `npm run test:dashboard:frontend -- 'follow-up-session-choices\.spec\.ts$' --reporter=line` — exit 0. 4 passed (4.64s), including "an older selected story keeps toolbar Follow up after Show latest 10". Log `/tmp/progressive-round2-followup.log`.
- `npm run test:e2e -- --workers=1 --reporter=line stories/recently-done-progressive-state.spec.ts` — exit 0. 2 passed (11.3s). Show latest 10 still reads nothing when the selected story's body was already asked. Log `/tmp/progressive-round2-state.log`.
- `npm run typecheck:dashboard` — exit 0. Log `/tmp/progressive-round2-typecheck.log`.

Navigation line 171 ran inside the navigation file and passed. The Intent spec, reset spec, and refresh spec were not repeated: this edit does not take their branch. Reset's Show latest 10 and project return have no selected record outside the prefix. Refresh's pending destination is the same gate the cursor and sidebar specs passed. No page object or e2e type changed, so `npx tsc --noEmit -p e2e` was not run.

## Consumers

Trace: `node .agents/skills/dough-execute-plan/scripts/consumer-trace.mjs --checkout <this checkout> --base c669b837536ffd5ab3f4586c9610fa8a753aebec`, exit 0, log `/tmp/progressive-round2-trace.log`. The derived term `collapsed` is the range flag's name and also every unrelated collapsed folder, sidebar, and disclosure. Those matches are excluded: the effect does not reach them.

Reached and proved this round:

- `boardProjection.ts`, `PageFrame.tsx`, `RecentlyDone.tsx`, `RecentlyDoneEntry.tsx`, and `sessionNavigation.ts`: the three previously failing end-to-end specs.
- `RecentlyDoneRangeActions.tsx`: Show latest 10 in the Follow up spec and in `recently-done-progressive-state.spec.ts`.
- `SelectedStoryActions.tsx`: the Follow up spec. Whole-story review and Follow up stay in Selected story actions. The assertions were not loosened.
- `keyboardReturn.ts`: the cursor spec's terminal close returns the keyboard after the same destination read.

Reused from round 1, because this edit does not change their asked set: `doneDetails.ts` callers (`useIntentStoryLens.ts`, `IntentStoryCoverage.tsx`, `doneStoryFollowUp.ts`, `StoryCardDependencies.ts`) and the Intent spec. `recently-done-read-gaps.spec.ts` imports the unchanged `recentlyDoneProblems` only.

`storyReferenceJourney.tsx` demands a destination and includes an older identity by the existing range fields. The new gate is the same pending-destination rule the cursor and sidebar specs passed. `includeOlderStory` is unchanged. No separate story-reference run.

No consumer-trace gap left for this effect.

## Next discriminating experiment

None. The cause is confirmed and the repair is in the working tree, uncommitted. Do not start slice 5's clock from this round.
