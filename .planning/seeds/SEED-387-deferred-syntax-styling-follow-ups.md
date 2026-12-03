---
id: SEED-387
status: active
planted: 2026-11-16
planted_during: Retaining SEED-377 deferred promises at wrap-up so they are not deleted with that seed
trigger_when: selected from the product backlog
scope: story
---

# SEED-387 — Deferred syntax styling follow-ups

Retained from SEED-377#extend-syntax-styling-in-code-diffs scope limits after that
story delivered path grammars for Markdown, JSON, CSS and YAML.

<a id="further-word-emphasis-follow-ups"></a>

### Further word-emphasis follow-ups

**Identity:** SEED-387#further-word-emphasis-follow-ups
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/964-emphasize-changed-characters-in-review-diffs/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f4ca5e7edb922c8e67b3b7d5e563075e1b4c18f118636d563426c4fa3d9a7a82","plan":"8b41872aa536e64caa0e895e3388d0a3f83a0493785250c0a8a37a73c704ec3c"}}
```

#### Goal

A developer reading a file diff in story review can see the part of an
identifier or number that changed. Small edits in long names and values
become easier to spot when assessing what the story changed.

#### Scope

- Within the current removed-then-added block, show character emphasis for a
  replacement with a clear word pairing and shared text at its edges. Shared
  text at the beginning and end reads as ordinary code. A segment inserted
  into or removed from a paired word gets emphasis on its own side.
- Keep block-based word emphasis for changes without a clear word pairing.
  Unrelated rewrites stay at line-level to avoid implying a correspondence,
  and very large blocks stay at line-level to keep the browser responsive.
- Compose the finer ranges with the existing underline, insertion and
  deletion semantics, syntax colors and plain text. Keep the diff's line
  numbers, copy text and line Follow up targets.

#### Key examples

- A removed line containing just `limit1` is replaced by `limit2`. Opening the
  diff shows `1` as a deletion and `2` as an insertion.
- `featureOldFlag` becomes `featureNewFlag`. The diff emphasizes `Old` and
  `New`, with `feature` and `Flag` readable as ordinary code. When
  `readBuffer` becomes `readBigBuffer`, only `Big` is emphasized on the
  added side. The reverse edit emphasizes `Big` on the removed side.
- `const limit = 20;` becomes `const limit = 25;`. The diff emphasizes
  `0` and `5` before syntax styling arrives and preserves those marks and
  number coloring when it arrives. Copying the lines includes both complete
  values and their line markers.
- `return cached;` becomes `throw new Error("stale");`. The diff still reads
  as a replacement of two whole lines.

## Unqueued follow-up candidates

- Relate changes across separate blocks, such as recognizing moved lines.
- Offer a side-by-side or merged inline word-diff view. Preserve meaningful
  line numbers and line Follow up where those views support them.
