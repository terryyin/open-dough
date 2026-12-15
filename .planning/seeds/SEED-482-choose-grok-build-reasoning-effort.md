---
id: SEED-482
status: active
planted: 2026-12-15
planted_during: Terry reported that the dashboard launch dialog would not let him choose a reasoning effort for any Grok Build model, and asked for that bug to be queued and executed
trigger_when: A developer chooses a Grok Build model in the dashboard and cannot select a reasoning effort
scope: story
---

# SEED-482 — Choose Grok Build reasoning effort for any listed model

## Why This Matters

A developer launching Grok Build from the dashboard needs to choose how much
reasoning the session uses. On 2026-12-15 the live `cursor-agent models`
listing contained only base ids, such as `grok-4.7` and `composer-2.5`. The
dialog still unlocked Reasoning effort only when a listed id carried an effort
suffix, so every current model left the control disabled. The CLI accepts
effort separately, with `--reasoning-effort`, and names one set for every
model: `low`, `medium`, `high`, and `xhigh`.

## Alternatives and Decision

Keep parsing effort out of model ids and update the parser whenever the
listing shape changes. That is what disabled the control, and a new model
would need another dashboard change. Pass the listed id as `--model` and the
chosen level as `--reasoning-effort`, and offer the CLI's one effort set for
every listed model. A new model then comes from the listing alone.

## Story Decomposition

<a id="choose-grok-build-reasoning-effort"></a>

### Choose Grok Build reasoning effort for any listed model

**Identity:** SEED-482#choose-grok-build-reasoning-effort
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planless","assessment":"ready","reasons":[],"basis":{"document":"5b93cfe378666e8a64766890bccdfa6672ea50e8ee0da5dbc64d9c73ba85de5b"}}
```

**Goal:** A developer launching Grok Build from the dashboard can choose a
reasoning effort for any model the Grok Build CLI lists, and a newly listed
model needs no dashboard change to offer that choice.

**Scope:** The model list stays whatever `cursor-agent models` prints. Effort
is not read from or written back into a model id. For Default, for Auto, and
for every listed model, Reasoning effort offers `low`, `medium`, `high`, and
`xhigh` and can be changed. Those four levels are the only ones offered
because the CLI rejects any other level (`use one of: low, medium, high,
xhigh`). An empty effort means the Grok Build setting and omits
`--reasoning-effort`. A chosen model is passed as `--model` with that listed
id. A chosen effort is passed as `--reasoning-effort` with that level. The
kept launch record stores the model and the effort as separate fields.

Out of scope: discovering new effort names from the CLI; changing Codex or
Claude Code effort behavior; refusing a launch because a particular model
might not honor a level the CLI's vocabulary allows.

**Key examples:**

- Given the CLI lists `grok-4.7` and does not list `grok-4.7-high`, when the
  developer chooses `grok-4.7`, Reasoning effort is enabled and offers `low`,
  `medium`, `high`, and `xhigh`.
- When the developer chooses `grok-4.7` and `high` and starts, the client is
  started with `--model grok-4.7` and `--reasoning-effort high`, and the kept
  record stores model `grok-4.7` and effort `high`.
- When the developer chooses `grok-4.7` and leaves effort empty, the client is
  started with `--model grok-4.7` and without `--reasoning-effort`.
- When the developer leaves the model on Default and chooses `high`, the
  client is started with `--reasoning-effort high` and without `--model`.
- When the listing later adds another base id, that model is offered and its
  Reasoning effort control offers the same four levels.

## Ordering and Scope Reduction

This is the whole fix. Shipping the separate flag and the shared effort list
is a safe stop; learning effort names from the CLI can wait.

## Open Decisions

None. The developer asked for this bug to be executed as the separate model
and effort arguments described above.

## When to Surface

A developer cannot choose a Grok Build reasoning effort, or a new model
appears in `cursor-agent models` without an effort suffix and the dialog
locks Reasoning effort again.

## Breadcrumbs

Terry, 2026-12-15: the dashboard would not let him select reasoning effort
for any model. Live `cursor-agent models` listed base ids only.
`cursor-agent --reasoning-effort not-an-effort` answered
`use one of: low, medium, high, xhigh`.
