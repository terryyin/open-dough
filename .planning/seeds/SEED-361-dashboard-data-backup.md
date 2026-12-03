---
id: SEED-361
status: active
planted: 2026-11-14
planted_during: Terry asked for a backup solution for the dashboard's growing local data
trigger_when: selected from the product backlog
scope: story
---

# SEED-361 — Back up and restore dashboard data

<a id="back-up-and-restore-dashboard-data"></a>

### Back up and restore dashboard data

**Identity:** SEED-361#back-up-and-restore-dashboard-data

```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/959-back-up-and-restore-dashboard-data/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"31b0c230ea774b58320d64ab793b46d8d14037e2eb938c7a950ed5536f588ce6","plan":"d50338627984fdacc5fab8b8c2376e53189a35e6a02ebaa1412aabd9a08e7fb3"}}
```

#### Goal

A developer who loses the dashboard's local data directory can recover its
saved projects, launch outcomes, and measured usage from an earlier verified
backup and resume using the dashboard.

#### Scope

- Capture a consistent copy of durable dashboard-owned data while ordinary
  writes can occur. Include project configuration for both environments,
  operational and permanent launch records, and saved usage, including the
  data needed to read any supported older usage format. Preserve the saved
  outcomes and token totals independently of native session files. Include
  user-authored story notes, saved noncredential settings, and retained local
  review and CI records. Restore historical evidence without restarting an
  earlier operation.
- Save each verified backup at a developer-selected private destination that
  can survive loss of the data directory. Show its location, capture time,
  verification result, and the data it contains. A failed or interrupted
  attempt leaves the prior verified backup available. A destination on the same
  disk covers directory loss only.
- Offer **Back up now** in System settings. After the developer configures a
  destination, back up daily while the dashboard is running and catch up when
  it next runs if a backup is due. Show the latest verified backup and failures.
  Keep the seven newest verified backups. Expire an older backup only after
  verification succeeds and its successor is available.
- Offer offline restore, with dashboard writers stopped. Verify the chosen
  backup before installing it into a clean dashboard data directory. An
  invalid backup or an occupied target leaves existing files untouched. The
  next dashboard start reads the recovered data. The archive and restored data
  have owner-only access. Enter the OpenAI API key again in System settings
  and choose a backup destination for the restored installation.

#### Architecture

[ADR 0008 — Project dashboard domain and architecture](../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state)
keeps local dashboard data separate from Git-owned project state. Recovery
keeps that authority with Git. Rebuildable caches, execution checkouts, native
sessions, live process state, and browser state are outside the recovery data
set. Restored history can identify a launch even if a native log or a Git
object referenced by that launch is unavailable.

The launch writer appends aged-out launches to permanent history before
replacing the active document. The usage writer replaces an older manifest
before removing the pages it references. A scratch observation against the
real stores captured an absent launch in the first interleaving and an
unreadable manifest in the second. Capture must see each linked set in a
recoverable state. Per-file atomic replacement alone cannot provide this.
[Launch record writer](../../dashboard/server/launchRecordDocument.ts),
[usage history writer](../../dashboard/server/usageHistory.ts).

Use the approved Pygardon pattern of capturing a consistent state, staging the
result privately, and publishing it only after verification. Here the data
owners coordinate file reads and writes. Pygardon's database transaction
provides consistency within one database. Bound retention to published backups
that passed verification. Keep machine credentials, live runtime state, and
backup destination configuration outside the archive.

#### Key examples

- After the original local data directory becomes unavailable, a restore into a
  clean dashboard data directory recovers project configuration, launch outcomes
  and the saved token usage, including records older than 30 days. The restored
  history is readable without native session files or replaying old launches.
- An interrupted backup or an invalid archive leaves the last verified backup
  available and the current dashboard data intact. The developer can see what
  was saved and which backup can be restored.
- A 31-day-old launch moves to permanent history during capture. The restored
  data retains that launch's outcome and saved usage. The launch appears once
  when the dashboard reads the two stores together.
- The dashboard opens after two days away. With a destination configured, one
  due backup is published even if two dashboard processes start. A successful
  eighth backup leaves the seven newest verified backups available. If the
  destination is unavailable, the dashboard shows the failure and leaves the
  previous backups in place.
