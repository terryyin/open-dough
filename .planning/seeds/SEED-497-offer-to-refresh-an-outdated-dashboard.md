---
id: SEED-497
status: active
planted: 2026-12-21
planted_during: SEED-494 follow-up on tabs left open across a Dashboard deployment
trigger_when: selected from the product backlog
scope: one story
---

# SEED-497 — Offer to refresh an outdated Dashboard tab

<a id="offer-to-refresh-an-outdated-dashboard"></a>

### Offer to refresh an outdated Dashboard tab

**Identity:** SEED-497#offer-to-refresh-an-outdated-dashboard
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

#### Goal

A developer who leaves a Dashboard tab open across a deployment learns when
a newer build is available and can choose when to refresh without interrupting
a review or terminal session.

#### Why this matters

After the [SEED-494 deployment](https://github.com/terryyin/open-dough/blob/c5dad28ce0d9beae736eb8c224cf186da78761bf/.planning/sessions/ddb2e0a0-591c-4777-91d0-871a80acac41.json),
older tabs showed no Done or published sessions until refreshed. A developer
could mistake missing results for lost history. The existing reload action
for a view that fails to load does not cover a view that opens with empty data.

#### Evaluation

- An open desktop tab or a phone tab resumed after deployment offers a
  non-blocking “A newer Dashboard version is available” notice with a
  “Refresh” action. Leaving it alone keeps the current view and focus.
- Choosing Refresh loads the new build and clears the notice. Never reload
  automatically.
- A project revision change alone, a failed update check or a tab already
  running the current build produces no update notice.
