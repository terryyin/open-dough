# Offer to refresh an outdated Dashboard tab

**Identity:** SEED-497#offer-to-refresh-an-outdated-dashboard

**Source:** [Offer to refresh an outdated Dashboard tab](../../seeds/SEED-497-offer-to-refresh-an-outdated-dashboard.md#offer-to-refresh-an-outdated-dashboard).

## Goal and scope

A developer whose Dashboard tab stays open across a production deployment
sees “A newer Dashboard version is available” with **Refresh** beneath the
banner, and chooses when to reload. The page never reloads itself.

Included: the seed's Scope and Key examples as written. Excluded: its scope
limits (no dismiss control, no description of what changed, no unsaved-text
warning, no second notice inside a maximized panel or System settings) and any
change to the existing **Reload dashboard** action in
[OnDemandViews](../../../dashboard/src/OnDemandViews.tsx).

## Current decisions

- **Deployment identity is the build's own commit.** The production build
  reads `HEAD` of the checkout it builds in, bakes it into the page, and emits
  it as `deployment.json` beside `index.html`. The page compares its baked
  identity with the served file, read from the page's base address without the
  browser cache. The watcher passes nothing: it runs from the development
  checkout, which may be older or newer than the commit it deploys.
- **Different means newer.** The watcher only ever activates a later commit of
  `main` or restores the one it was serving, so the page compares for
  inequality and keeps no ordering.
- **A page without a baked identity never asks.** The development server and
  the mounted frontend specs build none, so their pages make no deployment
  read and show no notice.
- **Anything but a readable identity is a failed check.** A refused
  connection, a non-success status, or a body that is not the identity
  document (an older deployment answers the address with its page) shows no
  notice and keeps the pace.
- **Pace and visibility are the existing ones.** Reuse
  [`usePageVisibility`](../../../dashboard/src/pageVisibility.ts) and
  `checkIntervalMs` from
  [revisionCheckSchedule](../../../dashboard/src/revisionCheckSchedule.ts).
  The project revision schedule itself is not reused: it needs a shown
  project snapshot, and the notice also serves pages with no project.
- **One notice component, two banner sites.** Render it directly beneath
  [`DashboardBanner`](../../../dashboard/src/DashboardBanner.tsx), which
  serves the configured and all-hidden pages, and beneath the no-projects
  banner in [App](../../../dashboard/src/App.tsx). It is a sibling row of the
  banner in the page column, so the Board's scroll position is kept. A
  maximized panel hides the page column with its banner
  ([side-panel.css](../../../dashboard/src/side-panel.css)); the notice stays
  there until the developer returns.
- **Wording.** Status text “A newer Dashboard version is available”; button
  **Refresh**. `role="status"`, no focus movement on appearance.

## North Star

- [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  the notice takes typed inputs (its loaded identity, a served-identity read,
  a reload action) and is mounted alone; test support gains only its page
  object.
- [Act as soon as the page allows](../../NORTH-STAR.md#act-as-soon-as-the-page-allows):
  mounted cases answer the read and assert with retrying expectations.
- [Plain Vitest for unit tests; Playwright only for E2E](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e):
  slices 2 and 3 are Vitest browser-mode specs; the real reload across a
  deployment is the one Playwright journey, in slice 4.

## Premises

| Premise | Consuming operation | Observation | Result |
| --- | --- | --- | --- |
| The checkout a production build runs in resolves `HEAD` to the deployed commit | Slice 1's build-time read | [`stageDeployment`](../../../dashboard/server/productionDeployment.mjs) runs `git rev-parse HEAD` in that directory and refuses a mismatch before `npm run build:dashboard`; the chain case below activated deployment A through it on 2026-12-22 at `734ceef62` | Settled |
| The page the production chain keeps open across its deployments is the real app with a banner | Slice 4's journey | Scratch `expect(state.page.locator("header.banner")).toBeVisible()` after activation in the first case of [production-watcher-updates.spec.ts](../../../e2e/runtime/production-watcher-updates.spec.ts), run with `npm run --silent test:e2e -- e2e/runtime/production-watcher-updates.spec.ts -g "repeated checks of unchanged main"` on 2026-12-22 at `734ceef62`: passed; page text “All projects are hidden”. Reverted | Settled: the page is the all-hidden page, served by `DashboardBanner` |
| That chain already holds one page across B → C | Slice 4's journey | The C case of the same spec ends with `page.reload()` then title `MAIN C`; the case before it leaves the page on `MAIN B` | Settled by reading; the journey replaces that reload |
| Every banner is one of two sites | Slice 2's mounts | `grep 'className="banner"' dashboard/src` at `734ceef62`: `DashboardBanner.tsx` and the no-projects header in `App.tsx` | Settled |

Unobserved and bounded by slice 2's proof: whether a built-app journey
asserts on every own-origin request. Its consumers run in that slice.

## Proof map

| Promise | Slice |
| --- | --- |
| A production build carries one identity in the page and in the served document; development carries none | 1 |
| A differing served identity shows one notice beneath the banner without moving focus or typed text; an equal one, a failed check, or a page without identity shows none; a failed check followed by a differing answer shows it | 2 |
| Two differing answers in turn keep one notice | 2 |
| Refresh asks for the reload | 2 |
| A hidden page makes no check; a page seen again checks at once | 3 |
| A project revision change alone shows no notice | 2 (the notice reads no project input) |
| A tab open across a real deployment gets the notice without a reload, and Refresh opens the new version with no notice | 4 |

## Ordered slices

### 1. A production build names its deployment

Type: Structure
Status: done

Internal change: a build-only Vite plugin in `dashboard/server/`, added to
[vite.config.mts](../../../dashboard/vite.config.mts), reads the checkout's
`HEAD`, bakes it into the page as its deployment identity, and emits
`deployment.json` carrying the same value. The development server bakes and
serves none. Nothing reads the identity yet. Enables slice 2.

Proof: a backend spec in `dashboard/backend-tests/runtime/` gives the plugin
a typed commit reader and observes the baked value and the emitted document
for a build, and neither for the development server. Then
`npm run build:dashboard` in the worktree and compare
`dashboard/dist/deployment.json` with `git rev-parse HEAD`. Run the
inventories that list `dashboard/server` files, per the added-file row of
[own executable proof](../../../.claude/skills/dough-story-refinement/references/executable-proof.md#choose-proof-from-the-changed-effect).

Delivered: [deploymentIdentityPlugin.ts](../../../dashboard/server/deploymentIdentityPlugin.ts)
puts the commit in the page head as `<meta name="dough-deployment-identity">`
and in `deployment.json` as `{"identity": "<sha>"}`. A page without the meta
has no identity. A build that cannot read its commit fails. Slice 2's reader
shares the meta name and document shape with the plugin through one module.

### 2. An outdated page offers Refresh beneath the banner

Type: Behavior
Status: done

Behavior: a visible page loaded from one deployment → the served identity
differs at a check → “A newer Dashboard version is available” with
**Refresh** appears beneath the banner on the configured, all-hidden and
no-projects pages; focus and typed text stay where they were; later differing
answers keep the one notice; **Refresh** reloads the page. An equal answer, a
failed check, or a page with no identity shows nothing, and a failed check
keeps the pace so the next differing answer shows the notice.

Proof: a mounted spec in `dashboard/frontend-tests/navigation/` mounts the
notice alone with a loaded identity, a served-identity read the case answers,
and a reload action it records, operated through a small page object beside
the spec. One case mounts it after a focused text field holding typed text.
Run the `navigation/` folder for the banner's existing readers. Because every
built-app page now makes a recurring own-origin read, run `npm run test:e2e`
once before delivery, awake on AC power under `caffeinate -s -i`.

Delivered: [NewerVersionNotice.tsx](../../../dashboard/src/NewerVersionNotice.tsx)
over the typed [deploymentSource.ts](../../../dashboard/src/deploymentSource.ts).
The full e2e run found one journey that counts every own-origin request: the
quiet minute of
[board-traffic.spec.ts](../../../e2e/observation/board-traffic.spec.ts) moves
3,580 more bytes for the four identity reads this plan decided, so its limit
is now 8,950 bytes and names that read.

### 3. A hidden page waits and a page seen again checks at once

Type: Behavior
Status: done

Behavior: a page hidden across a deployment makes no check → the developer
returns to it → it checks at once and the notice appears without a reload.

Proof: mounted cases in the same spec drive `visibilitychange` on the
document: no read while hidden across more than one pace, one read at once
on return, then the notice.

Delivered: cases only; slice 2's use of the visibility hook already held them.

### 4. Refresh on a tab left open across a real deployment opens the new version

Type: Behavior
Status: done

Behavior: a page loaded from deployment B stays open → the watcher activates
C → the notice appears within the check pace with the page still titled
`MAIN B` → **Refresh** → the page is titled `MAIN C` with no notice.

Proof: in the C case of
[production-watcher-updates.spec.ts](../../../e2e/runtime/production-watcher-updates.spec.ts),
replace the closing `page.reload()` with the notice page object's refresh
phase, which waits for the notice by a retrying expectation bounded by the
pace, then chooses **Refresh**. The file is at 248 of 250 lines: keep the
journey in the page object so the case gains no more than its import. Run
the whole spec file, awake on AC power under `caffeinate -s -i`.

Delivered: [newerVersionPage.ts](../../../dashboard/test-support/newerVersionPage.ts)
carries the journey; the whole chain passed. The spec is now at its 250-line
limit.

## Story obligations

### G1. A page-kind change drops the notice until the next check
Reported: slice 2 — "Hiding the last visible project, showing the first one, or adding the first project should therefore remount it. The notice would then be gone until the next check, up to 15 s."
Story clause: "Later deployments keep the same single notice."
Disposition: no user cost "learns when a newer build is available and can choose when to refresh": these changes are made in System settings, which covers the notice; Board, Intent and roster changes keep the one mounted notice, and after a page-kind change the next check shows it again within the ordinary pace.

### G2. A page hidden in its first frame misses the event
Reported: slice 3 — "In production: a page hidden in that moment after first render would miss the event. It would keep checking while hidden and not check at once on return."
Story clause: "While the page is visible, and promptly when a hidden desktop tab or a suspended phone tab is seen again."
Disposition: no user cost "learns when a newer build is available and can choose when to refresh": the window is about one frame after the first render, before the shared visibility hook listens; such a page keeps the ordinary pace, so it still shows the notice, and the next hide or return is heard.

## Verification and delivery

Focused commands, each for the spec the slice names:

```sh
npm run --silent lint -- --authored && npm run --silent test:dashboard:backend -- <spec>
npm run --silent lint -- --authored && npm run --silent test:dashboard:frontend -- <spec or folder>
npm run --silent lint -- --authored && npm run --silent test:e2e -- e2e/runtime/production-watcher-updates.spec.ts
```

Apply MakeMe and page-object selection before test edits
([AGENTS.md](../../../AGENTS.md)); the notice page object joins the Dashboard
Test Support page objects. Keep the default test timeout; the chain's cases
already set their own deployment timeouts. Keep the usual independent
refactoring, staged checks, delivery and CI review, and apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
throughout.

## Concern evidence

Slice-plan refinement was not needed: four slices, one outcome and proof loop
each, no file over the size check, and one model (compare the baked identity
with the served one) exercised by every example.

This review identified no remaining slice-specific concern.

## Execution complete

Product advice: no change. The delivered notice matches the story, and no
finding needs a correction. The page's idle traffic grew by about 3.6 kB a
minute, the cost of the check pace this plan chose.
