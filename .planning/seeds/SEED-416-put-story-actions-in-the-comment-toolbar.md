---
id: SEED-416
status: active
planted: 2026-11-20
planted_during: Requested one place for Dashboard story actions
trigger_when: a replacement story is selected from the product backlog
scope: eight stories
---

# SEED-416 — Dashboard action toolbar and review navigation

## Why this matters

Dashboard developers looking at one project currently use the banner for
perspectives and recent stories, the Dashboard actions row for Start session,
the project row for Refresh, and individual cards for other actions. The approved
design extends Dashboard actions so developers can act on the project or selected
story from one place. Review opens the appropriate scope. Controls for a
specific Recently done session stay with that session.

## Alternatives and decision

Keeping the current layout would preserve familiar entry points and require no
change. Moving only the two original story actions would improve discoverability
for completed stories but leave project launches, the story finder, and two
separate ways into review. A developer can already use the existing Intent
selector and card controls manually, but that still requires locating the right
entry point and choosing the right scope. The approved toolbar addresses that
navigation problem across Backlog, Taken, and Recently done. First establish
the toolbar with a real project launch. Then test the more consequential
assumption that one review action makes both project and story reading easy
to reach before retiring the selectors.

Effort estimates are relative. S covers a local behavior with focused proof.
M covers one end-to-end outcome across related Dashboard responsibilities and
their proof. L spans multiple workflows or a broad navigation conversion.
These are hypotheses for refinement and carry no time commitment.

## Ordering and scope reduction

Keep the block at the original backlog position. Project launch gives the
responsive toolbar a working purpose in the first increment. Scoped review
then validates the shared entry point while users can still use the old
selectors. Backlog, Taken, and Recently done yield independently useful
selected-story operations in workflow order. Story finding and the Board
return complete the navigation change once its ADR clauses are resolved.
Removing manual Refresh can come last. If scope must shrink, discuss deferring
Refresh first, then the selected-completed-story action move. Retain working
review access at each stopping point.

## Open decision

[ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
currently describes perspective-based UI navigation. Resolve the applicable
clauses through the human-owned ADR process before planning the view-selector
retirement for execution. Its Recent stories clause already names the toolbar
crosshair. The
approved design retains the shared review scope and the distinct Development
and Product intent concepts. Review itself can gain a shared entry while the
existing selectors still work.

## Shared design evidence

[Approved interactive Dashboard toolbar mockup](SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
It shows the intended end state, with sample story and session data. As each
Slice Plan is written, link to this same file and carry only the relevant
behavior into that plan. Keep the file through individual story wrap-ups
while any of the eight outcomes remain to be implemented. In the final
wrap-up after the complete design has landed, remove the mockup and its spent
planning references. Git retains its history.

## Story decomposition


<a id="return-to-the-board-without-view-switches"></a>

### Return to the Board without view switches

**Identity:** SEED-416#return-to-the-board-without-view-switches
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-416#return-to-the-board-without-view-switches","dependencies":[{"supplier":{"identity":"SEED-416#review-the-current-scope-from-the-toolbar","href":"seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar"},"implementation":"required","rationale":"The current selectors are the fallback route to project review. Removing them before the shared action ships would strand that workflow.","condition":"The shared Review changes action is published and opens the selected story comparison or the existing project Intent and repository browser with no selected story.","state":"satisfied","resolution":{"revision":"5dfb0c278cb1648c5b9cb4fd96d038d1a7403aec","path":".planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md#review-the-current-scope-from-the-toolbar","summary":"The shared toolbar Review changes action is published. With a story selected it opens that story's comparison: a Taken story opens its first changed file, and a Backlog story with no landed run explains that no comparison is available. With nothing selected it opens the existing Project Intent file and view, the repository browser. Proof on the merged tree: dashboard/frontend-tests/review/review-changes-current-scope.spec.ts and dashboard/frontend-tests/review/review-changes-project-intent.spec.ts. Removing the Development and Intent selectors and Back to Board stays in this consumer's own scope.\nCondition satisfied: The shared Review changes action is published and opens the selected story comparison or the existing project Intent and repository browser with no selected story.\nAccepted integration: fd482766f44682ccb663afb22eea278956dcff1f on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer uses the Board as the starting workspace and
  can go into review and return without choosing a global view mode.
- **Evaluation.** The Development and Intent selectors are gone. Review
  opens from the toolbar or a session-specific entry. Back to Board returns
  to the project and story context. Existing supported destinations and
  meaningful bookmarked URLs still open the correct content.
- **Effort hypothesis.** M, low confidence, assuming the prior story
  delivers the shared review entry. Check old perspective URLs and
  history, settings and story references during refinement. Resplit around
  an observable compatibility journey if that work exceeds M.
- **Safe stopping point.** Remove navigation code, tests, and documentation
  whose only responsibility was the retired selectors. Keep proof of
  supported destinations and shared review. Resolve the UI navigation
  clauses of ADR 0008 before executable planning.

<a id="rely-on-automatic-dashboard-refresh"></a>

### Rely on automatic Dashboard refresh

**Identity:** SEED-416#rely-on-automatic-dashboard-refresh
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

- **For / why.** A developer relies on automatic updates and can tell when
  the project was last checked without pressing Refresh.
- **Evaluation.** The page retains last-checked status and responds to a
  newly published revision through its automatic check. There is no manual
  Refresh control.
- **Effort hypothesis.** M, low confidence, if removing the manual path
  affects both client and server contracts. It may be S if every backend
  path is shared with automatic checks.
- **Safe stopping point.** Remove manual-only code, proof, and documentation.
  Remove a backend entry point only when its consumer check establishes it
  is unused. Keep the automatic check and its proof.
