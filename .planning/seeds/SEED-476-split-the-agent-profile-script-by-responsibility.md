---
id: SEED-476
status: active
planted: 2026-12-09
planted_during: SEED-475 wrap-up; a refactor pass stopped on the oversized agent profile script
trigger_when: selected from the product backlog
scope: one story
---

# SEED-476 — Split the agent profile script by responsibility

<a id="split-the-agent-profile-script-by-responsibility"></a>

### Split the agent profile script by responsibility

**Identity:** SEED-476#split-the-agent-profile-script-by-responsibility
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/991-split-the-agent-profile-script-by-responsibility/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"bcf322c9acb739d06d99a0c2131da5de2812d8ad82dc0f83c10e3d408d04a6c0","plan":"0998ce9941962d25057207bc64b08e8d12db9c837297ef181088d93183720b14"}}
```

#### Goal

A maintainer changing how agent names rotate, how an agent's Git identity is
formed, or how a published profile document is written and read finds each
rule in its own module and can change it with a refactor pass that
completes. Today
`Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs`
holds all three in 275 lines, over the 250-line limit, so any change that
touches it stops the refactor pass.

#### Scope

- Structure only: preserve the current behavior, Git author spelling,
  profile paths, settings, and published profile format (including legacy
  execution records without an activity field).
- One owner for each responsibility: name collections and rotation
  (`agentNames`, `nerdAgentNames`, `agentCollections`, `agentSettingsPath`,
  `agentRotationFor`, `selectAgentName`); Git identity (`agentIdentity`,
  `agentNameOf`, and the directory used to form the returned profile path);
  and the published profile document (`renderAgentProfile`, `parseAgentProfile`,
  `parseAgentProfileFile`, `profileAgentName`, hosts, modes, activities and
  validation).
- The workflow, Dashboard server and frontend, and test consumers of the
  source module import from the owning module, without a compatibility
  re-export. Keep all three modules usable from the browser and Node.
- Withdraw the externally unused `agentActivities` export, which SEED-475
  left in place because touching the file stopped its refactor pass
  (`df6fdbbf7`).
- Keep all edited checked files within the existing 250-line refactor
  limit. Necessary cohesive splits of oversized importers are included.
  Preserve all existing test cases and their assertions.
- Excluded: changes to assignment allocation, name collections, profile
  validation, Dashboard presentation, or the released installation.
  Installed managed copies and historical evaluation captures stay as they
  are until their own release/update or evidence lifecycle calls for change.
- The local gate for longer affected-suite checks requires an awake Mac on
  AC power under `caffeinate -s -i` (repository AGENTS.md).

#### Key examples

- Given either configured rotation and previously allocated names, selecting
  the next available agent returns the same name or the same exhausted or
  invalid-setting result as before.
- Given a known agent in either collection, resolving the Git identity or
  its published profile filename returns the same spelling, email and path;
  unknown names are handled as before.
- Given a preparation or execution assignment, rendering and reading its
  profile produces the same bytes, facts and validation errors; the legacy
  execution spelling and absence of unreported values remain unchanged.
- A maintainer following an import to change rotation, identity, or profile
  reading reaches the responsibility's own module; every checked resulting
  file is at most 250 lines. Both typechecks and affected tests pass without
  changing any test case.
