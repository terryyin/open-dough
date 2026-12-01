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


<a id="correct-the-board-return-focus-request-and-proof"></a>

### Correct the Board return's focus request and proof

**Identity:** SEED-416#correct-the-board-return-focus-request-and-proof
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/921-correct-the-board-return-focus-request-and-proof/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"17e2b8ef0386940607fe9638bb1def99234a8e15327d9f69ea25e0b29f75d32f","plan":"f560856808a1e0bb32de00d06572f83ec8a80eb548170276fc01ce305ec9f93e"}}
```

**Goal.** A Dashboard developer who presses **Back to Board** while published
work cannot be read keeps the keyboard where they put it when a later automatic
check recovers. Maintainers read the Board return's browser proof without a
shared fake that knows one helper's window, and the phone-width review check
again observes the review below the banner.

**Scope.** Bounded retrospective correction of
Return to the Board without view switches (`7eb65c0ed:.planning/seeds/SEED-416-put-story-actions-in-the-comment-toolbar.md`)
(commits `e2ee1a44..4c2de4e2`). Back to Board's request to focus **Review
changes** ends when the published read it waits for settles without published
work. Restore the GitHub ask counters local to the two CI comparison specs,
restore the 390px review placement and readability observation, and rename the
CI status round-trip helper. Every promise of that story and every expected
read count stay as they are.

**Plan:** [921 Correct the Board return's focus request and proof](../slice-plans/921-correct-the-board-return-focus-request-and-proof/PLAN.md)

<a id="prove-the-board-return-ends-its-focus-request-when-the-read-fails"></a>

### Prove the Board return ends its focus request when the read fails

**Identity:** SEED-416#prove-the-board-return-ends-its-focus-request-when-the-read-fails
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/922-prove-the-board-return-ends-its-focus-request-when-the-read-fails/PLAN.md"}
```

**Goal.** Maintainers of the Board return can trust that a regression is caught
when a developer presses **Back to Board** while the first published read is
still pending, that read fails, and a later recovery shows **Review changes**
and takes the keyboard from the control the developer chose.

**Scope.** Bounded retrospective correction of
[Correct the Board return's focus request and proof](#correct-the-board-return-focus-request-and-proof)
(commits `d259f81b..b73d1dd7`). Add the missing proof of one case: the focus
request ends when the read it waits for settles without published work. Every
other promise and behavior stays as it is.

**Plan:** [922 Prove the Board return ends its focus request when the read fails](../slice-plans/922-prove-the-board-return-ends-its-focus-request-when-the-read-fails/PLAN.md)
