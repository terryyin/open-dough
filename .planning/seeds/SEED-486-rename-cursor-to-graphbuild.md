---
id: SEED-486
status: active
planted: 2026-12-18
planted_during: Request to remove the name Cursor from Open Dough and use GraphBuild
trigger_when: selected from the product backlog
scope: one story
---

# SEED-486 — Rename Cursor to GraphBuild

<a id="rename-cursor-to-graphbuild"></a>

### Rename Cursor to GraphBuild

**Identity:** SEED-486#rename-cursor-to-graphbuild
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1016-rename-cursor-to-graphbuild/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"93cd9ccb35e38a7f02427b71bf076442999bc323887cda82af948c2c43aa51f5","plan":"3d3d2a2e0f1df50227fcfcb09ef0a01c5a53336141dcedf08adfa9704a557ca1"}}
```

#### Goal

A developer using the Open Dough host whose id is `cursor` sees GraphBuild.
The dashboard, the session's displayed host name, and the other words Open
Dough shows or sends for that host say GraphBuild, and checks of those words
require GraphBuild.

#### Scope

The spoken name of this host becomes GraphBuild everywhere Open Dough shows
it to a developer or writes it into an explanation or instruction: launch and
recovery text, session rows, and the checks that require a communicated name.
Today that name is Grok Build, with some developer-visible sentences still
saying Cursor.

The host id stays `cursor`. Recorded sessions, the `cursor/` branch
namespace, and the reporting instruction's host id keep working with no
migration. A line that carries that id is not the spoken name.

Cursor as the editor and installation target stays Cursor, including the
Accepted wording in
[ADR 0001](../../docs/adrs/0001-ubiquitous-language-accepted.md),
[ADR 0004](../../docs/adrs/0004-client-installation-and-update-accepted.md),
and
[ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md).
[ADR 0008](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md)
describes the Sessions sidebar with today's section title. Updating that
Accepted sentence is human-owned and outside this story. The product title
still changes with the host name.

Historical done records, spent plans, the changelog, other stories' titles,
and vendor addresses such as `api.cursor.com` stay as written.

No required restriction. A developer can still read Cursor in those excluded
places.

#### Key examples

- This host is available and shown as Grok Build. The developer opens it. The
  dashboard and the session's displayed host name say GraphBuild. They do not
  say Cursor or Grok Build.
- An explanation or instruction that names this host, and an expectation whose
  subject is that communicated name, require GraphBuild. They do not still
  require Cursor or Grok Build. The reporting instruction still records the
  host id `cursor`.
- A recorded session and its branch still use the host id `cursor`. Guidance
  about installing Open Dough into the Cursor editor still says Cursor.
