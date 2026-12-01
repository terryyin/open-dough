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

Before the toolbar work, Dashboard developers used the banner for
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
return complete the navigation change.
If scope must shrink, discuss deferring the selected-completed-story action
move. Retain working review access at each stopping point.

## Shared design evidence

[ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#dashboard-ui-concepts)
defines Board and review navigation and the Selected story shared across them.

[Approved interactive Dashboard toolbar mockup](SEED-416-dashboard-toolbar/dashboard-action-toolbar.html).
It shows the intended end state, with sample story and session data. As each
Slice Plan is written, link to this same file and carry only the relevant
behavior into that plan. Keep the file through individual story wrap-ups
while any of the eight outcomes remain to be implemented. In the final
wrap-up after the complete design has landed, remove the mockup and its spent
planning references. Git retains its history.

## Story decomposition


<a id="prove-the-board-return-ends-its-focus-request-when-the-read-fails"></a>

### Prove the Board return ends its focus request when the read fails

**Identity:** SEED-416#prove-the-board-return-ends-its-focus-request-when-the-read-fails
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/922-prove-the-board-return-ends-its-focus-request-when-the-read-fails/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"70cf377962c92b13cf5688b1b8bcb302fa1a699fd0909a627c09c94a82c7697c","plan":"651ad1b407354fa12094ede0fac2b04a5079be4a21f242f28995bc0219d64b63"}}
```

**Goal.** Maintainers of the Board return can trust that a regression is caught
when a developer presses **Back to Board** while the first published read is
still pending, that read fails, and a later recovery shows **Review changes**
and takes the keyboard from the control the developer chose.

**Scope.** Bounded retrospective correction of
Correct the Board return's focus request and proof
(`73d97e87:.planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md`)
(commits `d259f81b..b73d1dd7`). Add the missing proof of one case: the focus
request ends when the read it waits for settles without published work. Every
other promise and behavior stays as it is.

**Plan:** [922 Prove the Board return ends its focus request when the read fails](../slice-plans/922-prove-the-board-return-ends-its-focus-request-when-the-read-fails/PLAN.md)
