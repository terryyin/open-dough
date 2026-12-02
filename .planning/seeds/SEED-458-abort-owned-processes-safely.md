---
id: SEED-458
status: active
planted: 2026-12-03
planted_during: refactor pass of SEED-457#restore-live-dashboard-updates-after-a-redeploy slice 2
trigger_when: selected from the product backlog
scope: dashboard owned process termination
---

# SEED-458 — Abort owned processes safely

<a id="close-a-running-git-check-without-an-uncaught-eperm"></a>

### Close a running Git check without an uncaught EPERM

**Identity:** SEED-458#close-a-running-git-check-without-an-uncaught-eperm

#### Goal

A developer's dashboard server keeps running when a Git check it owns is
cancelled mid-run. Aborting an owned process group does not raise an uncaught
error, whatever state the group's members are in.

#### Scope

- Starting evidence, from 3 December 2026 on macOS: a backend spec variant
  created a second `ProjectRefresh` and closed it at teardown while its trunk
  check was still running. That variant was reverted. All 13 tests passed, but
  Vitest reported one unhandled error, `Error: kill EPERM`
  (`{ errno: -1, code: 'EPERM', syscall: 'kill' }`). The stack was
  `AbortSignal.abort` → `terminate` → `signalGroup` → `signalProcessGroup`
  (`dashboard/server/productionProcess.mjs`, the `kill(-pgid, signal)` call).
- `signalProcessGroup` suppresses EPERM only when the owned child has already
  ended (`ended`) and `ps` shows the group ended. Here the child's exit had
  not been seen yet. The error is thrown inside an abort listener, so nothing
  catches it. In the server, the same path could end the process.
- Keep a live permission failure visible to its owner. The change is how an
  abort-time failure is reported, not hiding it.

#### Key examples

- Closing a refresh while its trunk check's process group is exiting leaves
  no uncaught error, and the check's caller sees its cancellation.
- Signalling a live group that refuses permission still reports the failure
  to the code that asked for it.
