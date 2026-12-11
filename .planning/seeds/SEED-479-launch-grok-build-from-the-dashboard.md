---
id: SEED-479
status: active
planted: 2026-12-11
planted_during: Terry reported that Cursor was renamed to Grok Build and that the dashboard could not fetch its models
trigger_when: selected from the product backlog
scope: story
---

# SEED-479 — Launch Grok Build from the dashboard

The dashboard still launches the local agent through `cursor-agent` and calls
that host Cursor. On this machine that command is Grok Build 2.0.15, the same
program as `grok` and `agent`. Its `models` listing and session commands are
not the ones the dashboard parses and runs.

<a id="launch-grok-build-from-the-dashboard"></a>

### Launch Grok Build from the dashboard

**Identity:** SEED-479#launch-grok-build-from-the-dashboard
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1005-launch-grok-build-from-the-dashboard/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"bafd054badcc878ee484cad8beb55ac98e8e8b56824ebc317cd2063a1f688210","plan":"5fef8b103a7be702fae181acdecb1654eae5144dd2ad8d337221a0a6f451a08b"}}
```

**Goal:** A developer using the dashboard can choose Grok Build, see the
models the current CLI lists, and start a session the dashboard keeps.

**Scope:** The host launched through `cursor-agent` is shown as Grok Build.
The model dialog lists models from the current `models` output, including a
signed-out listing that only offers `default`. Starting a session creates a
new conversation with the current CLI and keeps it. Opening a recorded
session resumes its stored session id in its workspace with the current
resume command.

The stored host id stays `cursor`, and the invoked command stays
`cursor-agent`, so existing records, `cursor/` branches, and stored
continuation command names remain the same sessions. The CLI's own sign-in
stays the way a developer authenticates. The dashboard does not add a login
flow.

This story does not edit Accepted ADRs, retitle other backlog stories, or
take on cloud-agent launches or token usage. It does not rename code
identifiers or files, and it does not rewrite historical findings or
installed guidance that mentions Cursor as a past or separate tool.
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
still describes the Sessions sidebar's optional section as "Running Cursor
sessions". This story changes that section's developer-facing tool label and
leaves the ADR sentence for a human wording update.

#### Key examples

- The CLI is signed out and `cursor-agent models` prints a preamble, then
  `* default (default)`. The developer opens this host's launch dialog. The
  dialog lists that model and does not say the model list could not be read.
- The CLI prints several `* <id> (<name>)` models. The developer opens the
  dialog. Each printed model is offered, by its printed name, after the
  default choice.
- The developer chooses one listed model and starts a story session. The
  dashboard does not run `create-chat` or pass `--workspace`. It starts Grok
  Build in the project directory with a new session id and the chosen model,
  and it keeps the session.
- A session already recorded with host `cursor` and a session id is opened
  from the dashboard. The dashboard resumes that id in its workspace with the
  current resume command, rather than replaying a stored `--workspace` flag.
