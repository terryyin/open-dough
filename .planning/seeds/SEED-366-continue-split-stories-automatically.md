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
{"schemaVersion":1,"refinement":"refined","approach":"unselected"}
```

**Goal.** A developer whose named next story could not start learns of it
without watching the dashboard: a persisted message says which story was held
and why, on every frontend, until they mark it read. This is the dashboard's
first message for a developer to read.

**Scope.** Each
held automatic start (the outcome `dashboard/server/automaticStart.ts` keeps on
the reporting attempt, read through `keptAutomaticStart`) writes one
developer message: a persisted, machine-local record naming the project, the
story, what was held and why (with the detail observed, such as the failed
revision and its run, the not-ready reasons or the waiting dependency), and
when. Every frontend of that dashboard shows the same messages and their
unread count. A developer opens the story from a message and marks the
message as read; the read state is shared by all frontends and a read message
stays readable. A new message also raises the dashboard's existing desktop
notification, which opens the story. A next story named while automatic
starts are off writes no message.

*Deferred.* Moving session attention reports and other dashboard notices onto
developer messages; deleting messages; browser or phone push delivery.

**Key examples.**

- Given a report naming R while trunk's nearest finished build failed at
  revision F → a developer message on R says its automatic start was held
  because trunk's build failed at F, with its run. The desktop notification
  appears and opens R; the phone's dashboard shows one unread message.
- Given that unread message, marking it read on the phone → the desktop's
  unread count clears and the message stays in the list as read.
- Given R named while R waits on a dependency that is not satisfied → the
  message names the waiting dependency.
- Given an automatic start that started, or a next story named while the
  setting is off →
  no message is written.
- Given a completion whose reporting attempt is gone before its automatic
  start is evaluated → nothing starts and no message is written; a backend
  case drives `startAfterReport` with the attempt absent and asserts launch
  acceptance is never called. Intent Coverage at `a6daa0e36` confirmed that
  window has no maintained proof.

**UI.** The banner carries a Messages control with the unread count. It opens
the list of developer messages, newest first; each shows the story's title,
what happened, the detail and the time, opens its story as the Selected
story, and offers Mark as read while unread. Placement and wording follow the
[Dashboard UX/UI North Star](../../docs/dashboard-ux-ui-north-star.md).

**Architecture.** A *Developer message* is machine-local operational state
under [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state):
one machine JSON file, like story notes, keyed by project and story, with no
database and no workflow authority. It is written from the automatic
start's held outcome, not from a second evaluation. Desktop notification
reuses the session alerts' notifier and activation. Developer messages are
the first use of a store that session attention reports may later move onto;
build nothing for that move now.
