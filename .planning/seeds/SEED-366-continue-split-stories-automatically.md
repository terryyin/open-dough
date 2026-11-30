---
id: SEED-366
status: active
planted: 2026-11-15
planted_during: Terry made the eight-slice plan limit a hard rule that splits an execution at its last delivered slice
trigger_when: selected from the product backlog
scope: two stories
---

# SEED-366 — Continue split stories automatically

<a id="tell-the-developer-why-an-automatic-start-was-held"></a>

### Tell the developer why an automatic start was held

**Identity:** SEED-366#tell-the-developer-why-an-automatic-start-was-held
```json dough-story-dependencies
{"schemaVersion":1,"identity":"SEED-366#tell-the-developer-why-an-automatic-start-was-held","dependencies":[{"supplier":{"identity":"SEED-366#continue-a-ready-split-story-automatically","href":"seeds/SEED-366-continue-split-stories-automatically.md#continue-a-ready-split-story-automatically"},"implementation":"Automatic start whose held outcome and reason are kept with the reporting session's completion","rationale":"A developer message is written from a held automatic start; until the dashboard evaluates named next stories there is no hold to report, and a second evaluation would duplicate the start conditions.","condition":"SEED-366#continue-a-ready-split-story-automatically has landed on origin/main: the dashboard evaluates the next story named on a completion report and keeps a held outcome with its reason.","state":"satisfied","resolution":{"revision":"6cda0a62fe7a0a9db2083be971d6c74a26570d30","path":".planning/seeds/SEED-366-continue-split-stories-automatically.md#continue-a-ready-split-story-automatically","summary":"Landed on origin/main at a2edb3b6e. A completed report's --next-story is evaluated once after the receipt (dashboard/server/automaticStartAfterReport.ts → startNextStory in automaticStart.ts), and its outcome (started, held with reason and detail, or off) is kept on the reporting attempt's automaticStart; a start its start script refused reads as held through keptAutomaticStart.ts. Proved by automatic-start.spec.ts, automatic-start-holds.spec.ts (each outcome read back from the machine attempt store) and e2e/launches/automatic-start.spec.ts.\nCondition satisfied: SEED-366#continue-a-ready-split-story-automatically has landed on origin/main: the dashboard evaluates the next story named on a completion report and keeps a held outcome with its reason.\nAccepted integration: a2edb3b6e6d36865e7a7f5e15ed719d61ffed1f8 on origin/refs/heads/main."}}]}
```
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/916-tell-the-developer-why-an-automatic-start-was-held/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"b70b719b976098abbb70c45d7996e1f3e24de5d0aaf72dfa1c25d6a6b1bcb04f","plan":"fa92c858d84c8a97653eb8f4aecd11e3a186e62a67a47780e631535a0285bcf8"}}
```

**Goal.** A developer who expects a split story to continue automatically can
step away and later learn which continuation was held and why. The dashboard
calls their attention to the hold and gives them a place to read the evidence
and open the story when they are ready to act.

**Scope.** Each recorded hold produces one durable, machine-local developer
message per automatic start evaluation. It identifies the project and the
named next story and gives the time, reason and available detail of the hold.
Use the story title when available and the story identity as the fallback.
Include the reason observed at the time, such as the failed revision and its
run, the readiness reasons or the waiting dependency. The developer can open
the current story from the message to see what has changed since the hold.

Every frontend served by that dashboard shares the Messages list and its
unread count. Only **Mark as read** clears unread for that message. A read
message stays available. A new message also raises the existing desktop
notification where the notification sender is available. Its click opens
the story. The saved message remains available if desktop delivery fails or
the developer dismisses the notification.

*Deferred.* Moving session attention reports and other dashboard notices onto
developer messages, deleting messages, and browser or phone push delivery.

**Key examples.**

- Trunk's nearest finished build failed at F → a completion names R → the
  dashboard saves one unread message naming R, F and the recorded run. The
  phone frontend shows it, and activating the desktop notice opens R. A
  retry of the same report leaves the original message and read state intact.
- Desktop and phone both show the unread message → the developer marks it
  read on the phone → the desktop count updates and both lists retain the
  read message, including after reload.
- R is still waiting on a dependency → the start is accepted and the start
  script later refuses → one message appears with the refusal naming the
  waiting dependency. A not-ready refusal similarly keeps its reasons.
- The continuation actually starts, or automatic starts are off when the
  completion names R → the evaluation finishes → no message is written.
- A completion names R and its reporting attempt is lost before evaluation
  → the Dashboard processes the completion's follow-on → nothing starts and
  no message is written. Intent Coverage at `a6daa0e36` identified the missing
  regression proof through `startAfterReport`.

**UI.** A Messages control in the banner carries the unread count and opens
the list, newest first. A message can open its story as the Selected story
and offers **Mark as read** while unread. If the story cannot be opened, the
developer sees the existing story navigation feedback and can still read the
saved explanation.

**Architecture.** A *Developer message* is machine-local operational state
under [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state).
One machine JSON store retains the message independently of launch-attempt
retention. The reporting evaluation identifies the message, so distinct
holds for the same story can each be read and a retry preserves the first
record. `keptAutomaticStart` supplies the held outcome, including a refusal
recorded after acceptance. The start workflow keeps eligibility authority.
Both frontends use the same dashboard state; desktop delivery uses the
existing sender and story activation.

<a id="correct-held-automatic-start-alerts-and-titles"></a>

### Correct held automatic start alerts and titles

**Identity:** SEED-366#correct-held-automatic-start-alerts-and-titles
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/918-correct-held-automatic-start-alerts-and-titles/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"33374900b37a206fe4206185ae17568324137f681a0643393fb3d92f18ba9af5","plan":"3b98d8ef3b978357931ca7ab25947574437c1efc9f0241c1be3ed1c469f5f2b2"}}
```

**Goal.** A developer whose automatic start was held is alerted to every
saved hold, including one saved before the dashboard serves, and the alert
and message say which project and story it concerns. This correction makes
the delivered held-start messages and desktop alert keep their recorded
promises.

**Scope.** This correction covers the retrospective findings for
Tell the developer why an automatic start was held (commits
`d54769a`–`bcb6c74`). The observation saves and alerts a hold only once the
dashboard has a serving origin. The alert title names the project as
session alerts do. A hold for a story the backlog lists outside the queue
keeps the title from that answer. A backend case proves newest-first order
from saves in the opposite order. The attempt-store observation cost, the
destination chosen when several dashboard processes share the machine
stores, and the reason wording are out of scope.

**Plan.** [Correct held automatic start alerts and titles](../slice-plans/918-correct-held-automatic-start-alerts-and-titles/PLAN.md)
