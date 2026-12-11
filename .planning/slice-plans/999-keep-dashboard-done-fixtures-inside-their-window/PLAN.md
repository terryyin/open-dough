# Keep dashboard done fixtures inside their window

**Identity:** SEED-473#keep-dashboard-done-fixtures-inside-their-window

**Source:** [Keep dashboard done fixtures inside their window](../../seeds/SEED-473-keep-dashboard-done-fixtures-inside-their-window.md#keep-dashboard-done-fixtures-inside-their-window)

## Goal and scope

The dashboard frontend group passes as the calendar moves past its fixtures'
fixed done and session dates. Fixtures whose records a wall-clock window reads
move to clock-relative dates (`minutesAgo` from
`Distribution/tests/support/testDataDefaults.mjs`), keeping their order. This is
a test-only change: product code stays unchanged, and fixed dates that only
label or order records, or that no window reads, stay.

Exclusions: no permanent shifted-clock suite, setup file or CI job; the 40-day
check below is a scratch observation. Backend specs are out of scope.

No [North Star](../../../docs/dashboard-ux-ui-north-star.md) topic bears on this
work: it changes no dashboard behavior or presentation.

Apply [`dough-makeme`](../../../.agents/skills/dough-makeme/SKILL.md) and
[`dough-page-objects`](../../../.agents/skills/dough-page-objects/SKILL.md) when
their selectors enable them for the edited files. Failures follow the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).

## Execution context

Story Branch Mode, `codex/keep-dashboard-done-fixtures-inside-their-window`
in the established linked worktree of that name, integration checkout
`/Users/terryyin/git/open-dough`, origin/main. Publisher:
`dashboard-territory.local-open-dough`; Hibiki-chan. Initial revision
`46eef83e79502f8655d080e2038b7360fe43c230`; published Take and
execution-branch base `fc69fba8b67daf2ebd0fd6594f53855b11aa1f4f`.
Locked npm install, native prerequisites and dashboard typecheck passed.
CI source GitHub Actions `terryyin/open-dough`, `ci.yml` (CI), push to the
execution branch. Take on trunk unobserved; yielded observer
`hibiki-473-c2f798f6`, mailbox `/tmp/dough-ci-501/watch-Zz9Kua`,
PID 2591, shell session 77282, cell g12:13. Slice 1 published to the
execution branch at `655835c36ae6be8b8cc188ae6b1ef522f3de7307`. Its CI
coverage succeeded (run 48682793082, attempt 1). After server restart, the
old observer was stopped with no unread events and confirmed process exit.
Same coordinator rearmed mailbox `/tmp/dough-ci-501/watch-RSY8u2`, PID
37425, shell session 16836, cell 5. Evidence location:
`git rev-parse --git-path open-dough/evidence`.

## Shifted-clock check

The scratch observation behind every slice's proof. It shifts the browser's
`Date` before any spec module loads, so `minutesAgo` (which reads the clock
once at module load) moves with it, and it survives `vi.useRealTimers()`.
Apply it only in this workspace and revert it before any commit.

1. Write `dashboard/test-support/scratch-ahead.ts`:

   ```ts
   const offset = Number(import.meta.env.VITE_SCRATCH_AHEAD_DAYS ?? 40) * 86_400_000;
   const RealDate = Date;
   class AheadDate extends RealDate {
     constructor(...args: unknown[]) {
       if (args.length === 0) super(RealDate.now() + offset);
       else super(...(args as [string]));
     }
     static now() {
       return RealDate.now() + offset;
     }
   }
   globalThis.Date = AheadDate as DateConstructor;
   ```

2. In `dashboard/frontend.vitest.config.mts`, after `includeTaskLocation: true,`
   add `setupFiles: ["dashboard/test-support/scratch-ahead.ts"],`.
3. Run with `VITE_SCRATCH_AHEAD_DAYS=40`, and with `VITE_SCRATCH_AHEAD_DAYS=0`
   as the control.
4. Revert: delete the file and `git checkout dashboard/frontend.vitest.config.mts`.

Local gate: run full-group checks from a fully awake machine on AC power under
`caffeinate -s -i`.

## Decisive premises

| Premise | Consuming operation and result |
| --- | --- |
| The shifted-clock check finds exactly the window-dependent fixtures and discriminates. | At `ecb924d33`, Node 24.21.0, local macOS on AC power (load about 3): with the check applied, `VITE_SCRATCH_AHEAD_DAYS=40 caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend` failed 36 of 1139 cases in 10 of 377 files (491 s). The 10 files at offset 0 passed 46 of 46. The failing files: `sessions/recently-done-card-membership-mount`, `sessions/recently-done-card-membership-transition-mount`, `stories/recently-done-review-coverage-mount`, `stories/recently-done-session-review-mount`, `intent/intent-session-review-opening`, `intent/intent-session-scope-titles`, `intent/intent-story-session-details`, `launches/follow-up-availability`, `launches/follow-up-note-handoff` and `launches/follow-up-session-choices`. Reverted. |
| An earlier `vi.useFakeTimers`/`setSystemTime` form of the check gives false failures. | At the same revision, faking `Date` with Vitest timers, in `beforeEach` or at setup top level, also failed `intent-summary-story-comparison-sort` (already relative) and the review cue and review stream cases, because `minutesAgo` read the clock before the shift and `pollWithFakeTimers`' `vi.useRealTimers()` restored the real `Date`. The `Date`-subclass form above showed none of these failures. |
| +40 days covers every fixed fixture date. | `grep` over `dashboard/frontend-tests`, `dashboard/test-support` and `Distribution/tests/support` found no date after 2026-12-09, so every fixed date leaves the 30-day window by 2027-01-08, before the shifted clock's 2027-01-18. |

## Ordered slices

### 1. Recently done card fixtures complete relative to the clock

Type: Behavior
Status: done

Behavior: the shifted-clock check at 40 days → the card membership, card
membership transition, review coverage, session review and Intent session
specs run → they pass, and `catalogs` still lists its stories newest first.

Sources: `sessions/recently-done-card-membership-mount-page.ts` (`catalogs`'
template-literal `completedAt`, the follow-up launch dates, and any fixed date
the failing cases read) and the fixed `markedDoneAt` dates in
`sessions/recently-done-card-membership-transition-mount.spec.ts` and
`sessions/recently-done-card-membership-mount.spec.ts`. When an assertion reads
a moved date's text, assert the relative reading the product shows instead.

Proof: with the shifted-clock check applied, the seven files at 40 days and
at 0, then reverted. The 40-day run failing before the edit is the recorded
premise above.

```sh
npm run --silent lint -- --authored && VITE_SCRATCH_AHEAD_DAYS=40 env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/sessions/recently-done-card-membership-mount.spec.ts dashboard/frontend-tests/sessions/recently-done-card-membership-transition-mount.spec.ts dashboard/frontend-tests/stories/recently-done-review-coverage-mount.spec.ts dashboard/frontend-tests/stories/recently-done-session-review-mount.spec.ts dashboard/frontend-tests/intent/intent-session-review-opening.spec.ts dashboard/frontend-tests/intent/intent-session-scope-titles.spec.ts dashboard/frontend-tests/intent/intent-story-session-details.spec.ts
```

Repeat with `VITE_SCRATCH_AHEAD_DAYS=0`.

Accepted slice 1 proof: both planned seven-file runs passed 31/31 cases, at
40 and 0 days. Independent refactor removed an extra order assertion from a
membership-only test; the two-file recheck (membership plus the dedicated
`recently-done-story-card-sessions-mount.spec.ts` ordering case) passed 6/6
at both offsets, with the other six files' proof unchanged.
`catalogs` assigns `minutesAgo(110 + index * 60)`, strictly descending
completion timestamps from one module-load clock; DoneCatalogBuilder
preserves input and map order. All relative launch/done chronology is
preserved. Authored lint and typechecks passed; scratch files and config
edit reverted. Reports and terminal run records: `slice1-implementation.md`,
`slice1-ahead{40,0}.log.run.json`, `refactor1-review.md`,
`refactor1-ahead{40,0}.log.run.json` in the evidence location. No product
or generation changes. Independent refactor complete.

### 2. Follow-up fixtures mark done relative to the clock

Type: Behavior
Status: done

Behavior: the shifted-clock check at 40 days → the whole dashboard frontend
group runs → it passes.

Sources: `launches/follow-up-page.ts`'s `mountDoneFollowUps` catalog,
whose `Date.UTC(2026, 10, 28 - index, 12)` reaches
`useRecentlyDone` → `recentDoneRecords` → `isWithinDoneWindow`.
Inspection corrected the originally named November 17 sources: direct
`done(story)` merely labels the context, direct `markedDoneAt` fixtures
exercise session access or presence, and its Board `closedSession` is an
already observed retained record, bypassing server retention. Published
sessions have a separate window; none of those fixed retained marks reads
it. The story explicitly retains dates that no window reads.
The catalog now uses `minutesAgo((index + 1) * 24 * 60)`; distinct daily
ages of 1–11 days preserve newest-first order and the oldest-selection
Show latest 10 case.

Proof: the three follow-up files at 40 days and at 0, then the whole group at
40 and at 0 under the local gate, with the shifted-clock check applied, then
reverted.

```sh
npm run --silent lint -- --authored && VITE_SCRATCH_AHEAD_DAYS=40 env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend -- dashboard/frontend-tests/launches/follow-up-availability.spec.ts dashboard/frontend-tests/launches/follow-up-note-handoff.spec.ts dashboard/frontend-tests/launches/follow-up-session-choices.spec.ts
npm run --silent lint -- --authored && VITE_SCRATCH_AHEAD_DAYS=40 caffeinate -s -i env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:frontend
```

Repeat each with `VITE_SCRATCH_AHEAD_DAYS=0`. The whole-group run is the broader
check because the moved fixtures are shared page objects that other journeys
may import.

Accepted slice 2 proof: all three planned files passed 15/15 at each
offset. Full frontend group passed **377 files and 1142 tests** at each
offset (234.59 s Vitest at +40, 212.54 s at zero); both authored lint and
dashboard/distribution typechecks passed. Run records:
`slice2-ahead{40,0}.log.run.json` and
`slice2-full-ahead{40,0}.log.run.json` and their logs; focused report
`slice2-implementation.md` under the evidence location.
Mac on AC and awake, 16 cores, 48 GiB, free memory 43–45%, load ~16–18;
the runner's local-suite admission serialized each whole run with other
worktrees, under `caffeinate -s -i`, bounded 40-minute deadlines including
admission. No test failures. Scratch file and config line removed; no
product changes. Independent refactor: none — already clean. Slice 2's
selected toolbar journey observes eligibility, composer identity, focus
and selection across collapsing the eleventh entry. No named siblings
affect the slice; freshness unchanged at `7e412bb9d9856bb9b7b7fee321bfc6f26f3bec0f`.

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Card, review and Intent session journeys pass 40 days ahead | 1 | Seven-file shifted-clock run |
| `catalogs` keeps its newest-first order | 1 | Monotonic timestamp calculation and builder order; existing dedicated ordering case at 0 and 40 |
| Follow-up toolbar journeys pass 40 days ahead | 2 | Three-file shifted-clock run |
| The whole frontend group passes 40 days ahead and today | 2 | Whole-group runs at 40 and 0 |
| dashboard-frontend stays green on main after 2026-12-16 | 2 | Hosted CI after landing |

## Plan review

Refinement was not needed: two independent fixture sources, each with its own
focused proof, and no structure. This review found no remaining slice-specific
concern.

## Retrospective

Attributed implementation revisions: `655835c36ae6be8b8cc188ae6b1ef522f3de7307`
(slice 1), `45859eca8a5f7297a044b2fa043ad93aa6a1da59` (slice 2); the Take
is provenance, intervening trunk work is not attributed. Test fixture-only
changes preserve all previously maintained assertions and test discovery;
shifted-clock negative premise and positive full group settle the date-window
fault without any changed product behavior. No E2E development or change of
test boundary, no justified redundant-case deletion, no residue or correction.
No separate Intent Coverage request: setup dates changed, tested promises
and existing observations remain, and the planned clock fault discriminated.
Process review: slice 1 briefly added an order assertion in a membership-only
case; independent refactor removed it and preserved the dedicated order
case, two bounded focused rechecks (5.27 s/4.84 s plus lint) passed.
Slice 2 corrected the originally identified source on inspection before
editing. No outstanding process correction or material new finding warrants
displacing the existing bounded process record. The full group admission
serialized other worktree proofs as intended; restart recovery preserved
results and observer ownership. CI for the last increment remains pending.
No new product priority; the fixture repair is consistent with maintained
intent and justified protection cost.

## Execution complete

Product advice: no change; preserve the existing direction and backlog.
