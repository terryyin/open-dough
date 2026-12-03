---
id: SEED-459
status: active
planted: 2026-12-03
planted_during: Terry's annotated review of the Dashboard Board
trigger_when: selected from the product backlog
scope: Dashboard actions and Board story and session cards
---

# SEED-459 — Simplify Dashboard story and session cards

<a id="simplify-dashboard-story-and-session-cards"></a>

### Simplify Dashboard story and session cards

**Identity:** SEED-459#simplify-dashboard-story-and-session-cards

#### Goal

A developer using the Dashboard Board can start or resume work from the
toolbar, see at a glance which stories are being refined or executed, and
identify who worked on each completed session in a consistent card.

#### Acceptance examples

1. **Toolbar order.** Put Start refinement before Start execution. Add a
   separator after the work actions, then group Review changes with Notes in
   that order.
2. **One ongoing session per story.** In Backlog and Taken, enforce at most
   one ongoing session per story when admitting a start, including overlapping
   requests. When the selected story has an ongoing session, hide Start
   refinement and Start execution and show a single Open terminal action in
   their toolbar position. It targets that session. Remove the inline Open
   terminal control and the superseded action and display paths. When the
   session closes, the story's eligible start actions return.
3. **Remove active session details.** Remove the Session details disclosure,
   its resume command, the standalone Working label, and the redundant open
   session message from Backlog and Taken cards. The story header continues
   to show current progress and status, and actionable reports and failures
   remain available.
4. **Show live work on the card border.** Use a slowly moving border on a
   story card during active work. Use distinct colors for refinement and
   execution, preserve a visible selection cue, and stop the animation when
   the story is no longer working.
5. **Remove story-level attribution in Recently done.** Remove the aggregate
   agent and AI tool assignment from the parent story card. A story can have
   completed sessions with different assignments.
6. **Show completed session attribution directly.** Remove the Session details
   disclosure from completed session cards. On each session card within its
   story, show the session's own agent, human developer, and AI tool when
   recorded. Label its workflow explicitly as Execution, Refinement, or Ad hoc.
7. **Share the completed session card.** Render completed sessions in Recently
   done and in the Done section of Backlog and Taken story cards with the
   same UI component, presentation, and applicable actions. Keep rendering
   and interaction logic in that component so both surfaces stay consistent.

#### Cleanup and boundaries

- Remove the replaced UI code, styles, client requests, and response fields
  used only by the removed session details and inline controls. Remove API
  endpoints and backend code that have no remaining consumers after the new
  card takes over. Retain the data and operations still used for terminal
  access, visible attribution, reports, and review.
- Follow [ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md).
  Use live session evidence for the active border. Keep each completed session's
  identity, attribution, and comparison associated with its story.
