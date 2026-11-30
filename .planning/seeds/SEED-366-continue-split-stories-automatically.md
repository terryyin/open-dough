---
id: SEED-366
status: active
planted: 2026-11-15
planted_during: Terry made the eight-slice plan limit a hard rule that splits an execution at its last delivered slice
trigger_when: selected from the product backlog
scope: two stories
---

# SEED-366 — Continue split stories automatically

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
