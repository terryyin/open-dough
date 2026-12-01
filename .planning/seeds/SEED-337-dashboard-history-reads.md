---
id: SEED-337
status: active
planted: 2026-11-13
planted_during: Terry asked to reduce the history and detail sent to dashboard views
trigger_when: selected from the product backlog
scope: story
---

# SEED-337 — Read only the history the dashboard needs

<a id="read-only-the-history-the-dashboard-needs"></a>

### Read only the history the dashboard needs

**Identity:** SEED-337#read-only-the-history-the-dashboard-needs
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/926-read-only-the-history-the-dashboard-needs/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d6b67ed9fc19db461d1dd6dcdf9831d2cc2cf347ef1a9df3c5f020cd47c36031","plan":"612f8bf3683cd1ea0e6a0c711aa244f631c77b59582af4a23460d7303ab98aad"}}
```

#### Goal

Developers can open **Recently done sessions** and Project Intent's **CI status**
history with a smaller initial transfer, then inspect the underlying session or
CI evidence when they need it.

#### Scope

- Open **Recently done sessions** and reveal older rows using the compact
  listings already supplied by the machine overview. Preserve completion order,
  the reached range, selection, completed-story links, and review cues. The
  overview still supplies the listings the Board and other views use. When an
  action needs retained detail, read the selected session or its report by
  identity. Preserve the Board and sidebar paths to final reports, review,
  session details, and follow-up. When a launch followed by this page leaves the
  overview, resolve its retained attempt independently of session detail.
- Project Intent's **CI status** opens with the dates, measurements in CI time
  without runner waits, gaps and reasons, chart readout, and prior-build
  figures. Preserve the distinctions among a build's own measurement, a reused
  equivalent, a later trunk build, and a gap. An explicit inspection of a chart
  entry reads its evidence. Opening **Builds and evidence** reads the build and
  reference evidence for the displayed history, including run attempts and
  links, reference membership and median. Keep the chart readable while
  evidence is pending or unavailable. Associate detail with the project and the
  shown observation so a late answer cannot label another build or history.
  The selected-story and scoped chart responses belong to
  [Read CI history at a glance in story comparison and test Proof](https://github.com/terryyin/open-dough/blob/33eb3f8cd99cb7e9131d072bf06576ef01cf3eaa/.planning/seeds/SEED-331-read-ci-history-at-a-glance.md#read-ci-history-at-a-glance).
- Use compact subsets of Session, retained launch, CI build, timing, and
  evidence concepts, sharing one typed contract between `dashboard/server/` and
  `dashboard/src/` rather than duplicating payload shapes by hand. Preserve
  identities, names, units, and meanings, with the minimum necessary
  translation under
  [ADR 0002](../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md#5-use-a-clear-domain-model-and-map-directly-to-it-throughout-the-solution),
  and prove the server slicing and progressive UI disclosure in plain Vitest on
  strongly typed handlers and narrow owning components (embedded Chromium, no
  `@playwright/test` or new `test-support` wrappers;
  [Architectural North Star](../NORTH-STAR.md)).
  The [initial view’s typed inputs](../../Distribution/src/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability)
  should let its unit test suite render the list or chart before any report
  or build-detail answer exists. Retained evidence stays available through the
  existing local and authenticated boundaries. Deployed dashboard traffic
  observation belongs to [SEED-338](SEED-338-observe-dashboard-traffic.md#observe-dashboard-traffic-after-optimization).

#### Key examples

1. With more retained sessions than one range can show, expand **Recently
   done sessions** and scroll for older entries. The rows show their available
   review cues and completed-story links with zero retained-history requests.
   Open one final report or inspect one session's details. The requested
   evidence is usable and the browser receives no unrelated full sessions or
   attempts. A new completion while the sidebar is open preserves the reached
   range according to its existing rules.
2. After the page accepts a launch, a later overview omits the now-settled
   attempt before the page sees its outcome. Even with the optional sessions
   list closed, the page resolves the followed attempt and converges on the
   named session or reports the recorded launch problem.
3. Open **CI status** with measured builds, reference figures and a gap. The
   chart and summary appear before any evidence response. Activate one chart
   mark to read its landing and run evidence, or expand **Builds and evidence**
   for the displayed history and reference breakdown. A failed evidence read
   leaves the chart usable and can be retried. An answer for a superseded
   history cannot fill the current disclosure.
4. Compare request count, bytes and elapsed time to the first useful view and
   to inspection on the same representative retained data before and after.
   Include the already-conditional session overview/history and compressed
   transfers in the baseline. Initial transfers shrink on both paths without
   a request per visible row. Report inspection costs alongside the savings.

#### Evidence

[Expanding the sidebar](../../dashboard/src/SessionsSidebarOptionalSections.tsx)
currently triggers the full retained session-history read. A replay fixture
measured 9.88 MB decoded and 1.25 MB compressed
for that response. Project Intent's
[history view](../../dashboard/src/IntentCiHistory.tsx) uses the richer answer
for both its chart and evidence disclosure. These are separate read paths.
