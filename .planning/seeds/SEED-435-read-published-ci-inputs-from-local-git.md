---
id: SEED-435
status: active
planted: 2026-11-25
planted_during: Split of SEED-430 into independently verifiable published reads
trigger_when: selected after the Board shares a verified local Git observation
scope: one story
---

# SEED-435 — Read published Git inputs to CI from local Git

<a id="hold-automatic-start-on-unverified-git"></a>

### Hold an automatic start when the published head cannot be verified

**Identity:** SEED-435#hold-automatic-start-on-unverified-git
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/931-hold-automatic-start-on-unverified-git/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"1f601fa366421845c5aac2880de82876e22b402ebec9c5b91513790e1355a691","plan":"f99d7c42464e71992d29b91e632971422a5f89822a14d830d1d4fec1e93d1bff"}}
```

**Goal.** A developer who lets the Dashboard start the next queued story
after a landed report never gets a story started on a trunk whose published
head nobody verified. Today the automatic start confirms any unread base
judgment itself and starts, including when origin cannot be reached
(`dashboard/backend-tests/launches/automatic-start.spec.ts`, "an unread
build starts").

**Scope.** The automatic start holds when the fresh shared check of
published Git answers no verified head for the trunk: origin unreachable,
or a check that failed, was reused or was unrecorded. The hold reads like
the other automatic-start holds: its own reason, a detail naming the
trunk branch whose published head could not be verified, one Messages
entry and one notification. Nothing is accepted, so no native session and
no Taken claim follow. Every other base judgment keeps its current
automatic rule: pass starts; a failed build, or a running build after a
failed one, holds; any other running build or a CI read that could not be
judged at a verified head starts, confirming that judgment. The manual
start, its confirmation flow, and the Messages inbox are unchanged.

**Key examples.**

- Origin cannot be reached when a report naming a queued story lands. The
  start is held with a reason saying the published head is unverified and
  a detail naming `main`. One Messages entry and one notification appear;
  no execution is accepted and the story stays queued.
- The Git check verifies the trunk, but the CI provider cannot be read.
  The start proceeds, confirming that unread judgment at the verified
  revision, as today.
- After origin recovers, the developer opens the held story from its
  message and starts it manually. The manual start judges fresh Git again
  and asks or starts under its own rules.

**Source.** Product advice from the execution of
[Read published Git inputs to CI from local Git](https://github.com/terryyin/open-dough/blob/b70aee3844af49e2ea72059bf5916f0d3d03eedc/.planning/seeds/SEED-435-read-published-ci-inputs-from-local-git.md#read-published-ci-inputs-from-local-git),
accepted by the developer on 2026-12-01.
