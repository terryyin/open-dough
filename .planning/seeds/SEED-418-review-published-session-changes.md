---
id: SEED-418
status: active
planted: 2026-11-20
planted_during: Terry's review of cross-machine session attribution and follow-up context
trigger_when: selected from the product backlog
scope: published session attribution and Intent review
---

# SEED-418 — Review published changes by session

A developer should be able to find what a session contributed from any machine with the project repository. Today a completed story can be reconstructed from published history, while session comparisons depend on local launch records. [ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state) places the published association in the repository.

The [unified Intent review seed](https://github.com/terryyin/open-dough/blob/683bdd7d57da7559f695373d3f8424fc70dbb4a4/.planning/seeds/SEED-420-unified-intent-review.md) owns
the review destination and the Recent stories regression.
[Ad hoc story admission](https://github.com/terryyin/open-dough/blob/1ee3eb03b59a2133fdb73dddaf28c9d44fef2de8/.planning/seeds/SEED-439-complete-story-linked-ad-hoc-sessions.md#complete-story-linked-ad-hoc-sessions)
owns story association at startup. This seed owns session attribution and session
scope in Intent.

<a id="record-default-checkout-closes-under-their-own-session"></a>

### Record default-checkout closes under their own session

**Identity:** SEED-418#record-default-checkout-closes-under-their-own-session
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/971-record-default-checkout-closes-under-their-own-session/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"dd1b2d9dc449886830f9b006ac210b38a06c95333710d687ee6cd2bd96821b70","plan":"59d27ce2ac37f022d2f8a3ee701e846c9a5726f282560d240dabfa23d6d25227"}}
```

**Goal.** A developer reviewing published sessions finds every Dashboard
session that landed from the default checkout under its own record. Its record
names its own launch and story, never an earlier session's.

**Scope.** A Dough Land session close on the default checkout records the launch
that did the work, including a follow-up launch on a Done story that worked on
the default branch without branch entry. Stale native session evidence never
supplies a close's identity. Admission no longer leaves the borrowed checkout's
evidence open after wrap-up publishes that session's record. When a close
cannot name its own session, it stops before publishing work and says why.

**Key examples**

- An admitted ad hoc session runs natively in the default checkout and is
  finished by Story Wrap Up from its claim worktree. That session's record is
  published, and the default checkout keeps no open evidence for it.
- A later follow-up launch works on `main` in the default checkout and lands
  through Dough Land without a landing context. Its record names that
  follow-up's launch and Done story.
- A close finds unclosed native evidence whose session record is already
  on trunk. It never binds to that session.

**Evidence.** Observed on 2026-12-04. Admitted session `6908afb5…`
(SEED-454#ad-hoc-work) was wrapped up from a claim worktree on 2026-12-02 and
its record was published (`c029000e0`). `adoptAdmittedSession` in
`dough-story-wrap-up/scripts/trunk-closure-admitted-session.mjs` leaves the
borrowed checkout unchanged, so `.git/open-dough/session-record` in the
default checkout stayed open. The SEED-398 follow-up launch `12a3e0cd…` had no
`landing-context.json`: the Dashboard writes one only for an established
workspace or after branch entry. Its Dough Land close therefore fell back to
the native evidence in `dough-execute-plan/scripts/session-close-identity.mjs`.
It was refused with `session-story-conflict`, then with
`session-record-conflict` against `6908afb5…`. The work itself was accepted
(`5009c751b`), and the record was published by hand afterwards (`57133834f`).
