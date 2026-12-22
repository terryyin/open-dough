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
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1012-offer-to-refresh-an-outdated-dashboard-tab/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"c596df5cae46d3b5c43e201f223c24e1c96f8c180db677984a343bd6e6147daf","plan":"a142decc791c7cf295355a2548b31010338848bf1a841230c254d7a132f093d8"}}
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

#### Scope

- **Newer version.** The production Dashboard now serves a different
  deployment from the one this page was loaded from. A server-only
  deployment counts: an older page reading a newer server is the mismatch
  that showed empty data.
- **Notice.** One polite status, “A newer Dashboard version is available”,
  with a **Refresh** button, directly beneath the Dashboard banner. It takes
  no focus and leaves the current view, scroll position, typed text, open
  review and terminal as they are. Later deployments keep the same single
  notice. While a maximized side panel or System settings covers the banner,
  the notice waits there and shows when the developer returns to the page.
- **When the page learns.** While the page is visible, and promptly when a
  hidden desktop tab or a suspended phone tab is seen again.
- **Refresh.** Reloads the page at its current address, so the new version
  opens without the notice.
- **Required restriction.** The page never reloads itself: a reload discards
  typed text and interrupts reading, so only the developer chooses the moment.
- **No notice.** A project revision change alone, a check that fails or goes
  unanswered while the Dashboard restarts, a page already on the served
  deployment, and the development Dashboard, whose hot reload already
  applies edits.
- **Scope limits.** No dismiss control, no description of what changed, no
  warning about unsaved text before Refresh, and no second notice inside a
  maximized panel or System settings. The existing **Reload
  dashboard** action for a view that fails to load stays as it is.

#### Key examples

- A desktop tab shows a story's review with a half-typed comment → production
  deploys a later commit → the notice appears beneath the banner; the comment, focus
  and review stay untouched.
- The developer chooses **Refresh** on that notice → the page reloads at the
  same address on the new version, with no notice.
- A phone tab sits in the background across a deployment → the developer
  returns to it → the notice appears without a reload.
- Two deployments pass while a terminal is open → one notice shows; the
  terminal session continues.
- The project publishes a new revision with no Dashboard deployment → the
  Board updates as today, with no notice.
- The Dashboard is restarting and the page's check fails → no notice; once
  the new deployment answers, the notice appears.
- A tab opened after the deployment → no notice.
