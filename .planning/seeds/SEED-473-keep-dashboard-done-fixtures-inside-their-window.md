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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

Developers publishing to main keep a green dashboard-frontend job as the
calendar moves. On 2026-12-09 `intent-summary-story-comparison-sort.spec.ts`
lost its Story A card because its fixture completed the story at a fixed
2026-11-09 date, outside Recently done's 30-day wall-clock window
(`isWithinDoneWindow`); `5cacc4a2a` moved that fixture to `minutesAgo(5)`.

#### Scope

- Frontend specs and page objects that give fixed `completedAt` or
  `markedDoneAt` dates to records Recently done or session retention reads.
  Candidates found on 2026-12-09, with the date each leaves the window:
  recently-done session attribution, published counterpart and card
  membership (2026-12-16); `follow-up-page.ts`, the `follow-up-*.spec.ts`
  files and `selected-taken-follow-up.spec.ts` (2026-12-17);
  `selected-taken-terminal.spec.ts` (2026-12-30);
  `selected-ongoing-terminal.spec.ts` (2027-01-02).
- Each either moves to a clock-relative date (`minutesAgo` from
  `Distribution/tests/support/testDataDefaults.mjs`) or is shown not to depend
  on the window. Fixed dates that only label or order records stay.

#### Key examples

- With the page clock or system date moved 40 days ahead, every listed spec
  still passes.
- A spec whose fixed date only names a check time, not a done record's age,
  keeps that date.

#### Evaluation

The listed specs pass under a date 40 days ahead of today, and
dashboard-frontend stays green on main after 2026-12-16.
