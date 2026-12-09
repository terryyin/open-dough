---
id: SEED-473
status: active
planted: 2026-12-09
planted_during: SEED-472 CI repair found a dashboard frontend fixture whose fixed completion date left Recently done's 30-day window
trigger_when: selected from the product backlog, before 2026-12-16
scope: one story
---

# SEED-473 — Keep dashboard done fixtures inside their window

<a id="keep-dashboard-done-fixtures-inside-their-window"></a>

### Keep dashboard done fixtures inside their window

**Identity:** SEED-473#keep-dashboard-done-fixtures-inside-their-window
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/999-keep-dashboard-done-fixtures-inside-their-window/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"92979c3caf8ad30e824d242e6a456aca057874b0d9d7e54ead44f0a62a36116d","plan":"24937289e414723db2573ab96ccb46e9476b0bdad05444f0f1948c6525d09cf4"}}
```

#### Goal

Developers publishing to main keep a green dashboard-frontend job as the
calendar moves. On 2026-12-09 `intent-summary-story-comparison-sort.spec.ts`
lost its Story A card because its fixture completed the story at a fixed
2026-11-09 date, outside Recently done's 30-day wall-clock window
(`isWithinDoneWindow`); `5cacc4a2a` moved that fixture to `minutesAgo(5)`.

#### Scope

- Dashboard frontend fixtures whose fixed done or session dates feed a
  wall-clock window. A run of the whole frontend group on 2026-12-09 with the
  browser clock 40 days ahead failed 36 cases in 10 files, all green at no
  offset. They trace to three fixture sources:
  - `sessions/recently-done-card-membership-mount-page.ts`: `catalogs`
    completes stories at `2026-11-16T1x` (a template literal), and its
    follow-up launches carry fixed dates. It feeds card membership, the
    stories' review coverage and session review, and Intent's session review
    opening, session scope titles and story session details (2026-12-16).
  - `sessions/recently-done-card-membership-transition-mount.spec.ts`: its
    follow-ups are marked done at fixed 2026-11-16 times (2026-12-16).
  - `launches/follow-up-page.ts` and the `follow-up-*.spec.ts` files that
    mark done at 2026-11-17: availability, note handoff and session choices
    (2026-12-17).
- Each moves to clock-relative dates (`minutesAgo` from
  `Distribution/tests/support/testDataDefaults.mjs`, which reads the clock
  once when the module loads), keeping the records' order. Fixed dates that
  only label or order records, or that no window reads, stay. The same run
  showed recently-done session attribution, published counterpart,
  `selected-taken-follow-up`, `selected-taken-terminal` and
  `selected-ongoing-terminal` do not depend on the window; they stay.
- No fixture date is later than 2026-12-09, so every fixed date leaves the
  30-day window by 2027-01-08, inside the 40-day check.
- Scope limit: no permanent shifted-clock suite or CI job. The 40-day check
  runs as a scratch observation during execution.

#### Key examples

- With the browser clock 40 days ahead before the specs load, the whole
  dashboard frontend group passes; today the card membership, review
  coverage and follow-up toolbar cases fail there.
- `catalogs` lists its stories newest first after the change, as before.
- A spec whose fixed date only names a check time, not a done record's age,
  keeps that date.

#### Evaluation

The dashboard frontend group passes with the browser clock 40 days ahead,
and dashboard-frontend stays green on main after 2026-12-16.
