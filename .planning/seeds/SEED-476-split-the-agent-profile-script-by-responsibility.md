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
{"schemaVersion":1,"refinement":"not-refined","approach":"unselected"}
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

- Structure only; product behavior and the published profile format stay as
  they are.
- Separate three responsibilities: the name collections and rotation
  (`agentNames`, `nerdAgentNames`, `agentCollections`, `agentRotationFor`,
  `selectAgentName`), the Git identity (`agentIdentity`, `agentNameOf`),
  and the published profile document (`renderAgentProfile`,
  `parseAgentProfile`, `parseAgentProfileFile`, `profileAgentName`, the
  host, mode and activity vocabularies and their validation).
- 36 production files import the script (16 in `Distribution/src`, 12 in
  `dashboard/server`, 8 in `dashboard/src`), and so do test and test-support
  files; each takes its names from the module that owns them.
- Withdraw the `agentActivities` export, which nothing outside the script
  reads. SEED-475 left it exported because touching the file stopped the
  refactor pass (`df6fdbbf7`).

#### Key examples

- Every checked file that results holds at most 250 lines.
- `npm run typecheck:distribution`, `npm run typecheck:dashboard` and the
  tests that import the script pass with no test case changed.
