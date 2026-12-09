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
Status: planned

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

### 2. Follow-up fixtures mark done relative to the clock

Type: Behavior
Status: planned

Behavior: the shifted-clock check at 40 days → the whole dashboard frontend
group runs → it passes.

Sources: `launches/follow-up-page.ts` (`completedAt` and `markedDoneAt` at
2026-11-17) and the fixed `markedDoneAt` dates in
`launches/follow-up-availability.spec.ts` and
`launches/follow-up-session-choices.spec.ts`; `follow-up-note-handoff.spec.ts`
reads them through the page.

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

## Proof map

| Promise | Slice | Proof |
| --- | --- | --- |
| Card, review and Intent session journeys pass 40 days ahead | 1 | Seven-file shifted-clock run |
| `catalogs` keeps its newest-first order | 1 | The card membership cases that read the order, at 0 and 40 |
| Follow-up toolbar journeys pass 40 days ahead | 2 | Three-file shifted-clock run |
| The whole frontend group passes 40 days ahead and today | 2 | Whole-group runs at 40 and 0 |
| dashboard-frontend stays green on main after 2026-12-16 | 2 | Hosted CI after landing |

## Plan review

Refinement was not needed: two independent fixture sources, each with its own
focused proof, and no structure. This review found no remaining slice-specific
concern.
