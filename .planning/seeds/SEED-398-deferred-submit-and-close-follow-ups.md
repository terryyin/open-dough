---
id: SEED-398
status: active
planted: 2026-11-18
planted_during: Wrap-up of SEED-385#submit-and-close-the-dashboard-terminal deferred promises
trigger_when: selected from the product backlog
scope: story
---

# SEED-398 — Evaluate immediate submit and close

<a id="evaluate-immediate-submit-and-close"></a>

### Evaluate immediate submit and close

**Identity:** SEED-398#evaluate-immediate-submit-and-close
```json dough-story-state
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
```

Dashboard developers sending a follow-up could return to their work sooner if
the panel could close as soon as the native session has received Enter. Decide
whether that timing is reliable enough to offer. Observe whether the prompt
reaches the native Claude and Codex sessions when the attachment closes, and
identify what receipt, if any, can prove delivery before detaching.

The current action waits for the session to leave ready. A browser send alone
cannot establish that the native client got the Enter before hangup. This
story is the timing investigation deferred by the
[confirmed submit-and-close story](https://github.com/terryyin/open-dough/blob/8721047b7eeaa42ace71ae82ec8413eb3abc21f9/.planning/seeds/SEED-398-deferred-submit-and-close-follow-ups.md#deferred-submit-and-close-follow-ups).
