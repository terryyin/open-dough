---
id: SEED-395
status: active
planted: 2026-11-17
planted_during: Wrap-up of SEED-390#group-ad-hoc-follow-ups-with-their-done-story deferred promises
trigger_when: selected from the product backlog
scope: story
---

# SEED-395 — Richer Done follow-up card cues

<a id="richer-done-follow-up-card-cues"></a>

### Richer Done follow-up card cues

**Identity:** SEED-395#richer-done-follow-up-card-cues

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/963-richer-done-follow-up-card-cues/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"4acdc51c62ea90c2fbdd0219f18f717037605feb6e725c26bea5b0e75438a318","plan":"f4742412ba4c0ad92a9a5e544d6cc1e01437fe63dbb102a639a92a51d03aebde"}}
```

#### Goal

A developer returning to a Done story can tell which follow-up work is
still open, recognize the source of a closed follow-up from the Sessions
sidebar, and find earlier follow-ups in Intent before continuing the story.

#### Scope

- Add a visible, accessible cue on a Done story's Recently done card when
  any of its retained follow-ups are still open. Use the session's Open or Done
  state. The story's published Done status and the session's native activity
  are separate facts.
- Name a closed follow-up's source story in the Sessions sidebar's Recently
  done session details even if its source card is outside the visible Board
  range or its Done record is unavailable. Its saved story identity is
  sufficient when the title is unavailable.
- Identify earlier closed follow-ups on the Done card and let the developer
  open the source story in Intent with the chosen follow-up selected. Intent
  shows the details and any published comparison it has for that session.
  The selected story's existing Follow up action starts under that story.
- Sessions appear on the Board through their story cards under the
  [SEED-439 placement decision](https://github.com/terryyin/open-dough/commit/bcbb81072978a4e87f3df3c246e9049f843782ac).
  The Sessions sidebar supplies the source cue when the card is unlisted.
  The [follow-up context story](https://github.com/terryyin/open-dough/blob/9d70e5741139db0443e0cf37f16c0881c7b1b55f/.planning/seeds/SEED-415-choose-clear-follow-up-context.md#choose-clear-follow-up-context)
  owns the receiving message and optional attachments.

#### Key examples

- A listed Done story holds two open follow-ups and one closed follow-up.
  On the Board its card signals two open follow-ups, and each session has
  one Board home. Marking the last open follow-up Done clears the cue.
  Reopening one restores the cue on the same Done card.
- A developer opens Session details for a retained closed follow-up in the
  Sessions sidebar while its source has no listed card. The details name its
  recorded source story and keep the follow-up's own title and close time
  identifiable.
- A Done story holds two distinct closed follow-ups. Opening either from
  its card shows the source story and that session in Intent. A published
  comparison belongs to the chosen session. For a retained session without
  one, Intent shows the available session details and explains the missing
  comparison. A new story Follow up uses the same source story.
