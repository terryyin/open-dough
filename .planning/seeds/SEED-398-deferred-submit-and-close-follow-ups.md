---
id: SEED-398
status: active
planted: 2026-11-18
planted_during: Wrap-up of SEED-385#submit-and-close-the-dashboard-terminal deferred promises
trigger_when: selected from the product backlog
scope: story
---

# SEED-398 — Deferred submit-and-close follow-ups

Retained from SEED-385#submit-and-close-the-dashboard-terminal after Command+Enter
submit-and-close on a ready focused terminal shipped.

<a id="deferred-submit-and-close-follow-ups"></a>

### Deferred submit-and-close follow-ups

**Identity:** SEED-398#deferred-submit-and-close-follow-ups

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/963-deferred-submit-and-close-follow-ups/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f25fc438af7067efe933cb4870091d06637bbb38c07f9ba83a90b8aaffbde5b3","plan":"3b42f282561cd8bc686d729062115baf473880b7826d6c6482104109facd6774"}}
```

#### Goal

A developer can discover Submit and close in the Dashboard Side panel and
send a ready follow-up without returning focus to terminal input. Closing
the panel returns them to the Dashboard while the native session continues.

#### Scope

- Offer a visible, keyboard-operable **Submit and close** action in the Side
  panel terminal. It submits through the same operation as Command+Enter.
- Extend Command+Enter to focus elsewhere in the same terminal panel. Keep
  the chord available to controls elsewhere in the Dashboard and preserve the
  existing dialog and settings exclusions so the chord cannot submit to a
  terminal while the developer is acting elsewhere.
- Submit one ordinary Enter only when that terminal accepts input and its
  session is ready for a follow-up. Plain Enter still submits without closing,
  and Close still dismisses the panel without submitting.
- Close after that session leaves ready. When confirmation is unavailable,
  keep the panel open and tell the developer what happened.
- Defer an immediate-close option. The
  [SEED-385 direction](https://github.com/terryyin/open-dough/blob/7aa8607c0ceb18560024f57961584fc545a3d6fd/.planning/seeds/SEED-385-submit-and-close-the-dashboard-terminal.md#submit-and-close-the-dashboard-terminal)
  records why a local send is insufficient. Closing can hang up a Claude or
  Codex attachment client before it passes the input to the agent. The current
  [terminal input path](../../dashboard/src/attachedTerminal.ts) confirms only
  that the browser offered the input.

#### Key examples

1. A connected terminal is ready with a follow-up typed. The developer
   selects **Submit and close**. The terminal receives one Enter. The panel
   stays open while the session is ready and closes as for **Close** when
   the session becomes working.
2. The same terminal is ready and focus is on a session action in its Side
   panel. Command+Enter submits once through the same operation. When focus is
   in a Dashboard dialog, the chord leaves the terminal and its panel alone.
3. If the session is already working, or its terminal cannot accept input,
   invoking Submit and close sends no Enter and leaves the panel open.
4. The developer submits while ready, and the attachment disconnects before
   the session leaves ready. The panel stays open and reports that
   confirmation is unavailable.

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
