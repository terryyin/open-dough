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
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/975-close-a-running-git-check-without-an-uncaught-eperm/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"24bea4d14a717cc1ea0fdf0ab1298758d70392f09744052d9d9f120d995eba1e","plan":"05f114c7eef0b51a0b88b34b561550a198ea02e19ca22e62eb83fe219fa664fa"}}
```

#### Goal

A developer can close a Dashboard project refresh while its shared Git check
is running. The check's caller gets the usual cancellation result once the
transport closes, and the Dashboard avoids an uncaught process error.

#### Scope

- This story covers cancellation of Dashboard-owned Git transports, including
  Git's helper processes. Closing a refresh still waits for its running
  transport to close. A signal refusal on a live group remains visible to the
  operation that owns the process.
- On 3 December 2026 on macOS, a backend spec variant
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

#### Key examples

- With a Board trunk fetch held in its transport, close the project refresh
  as the group exits and signalling reports `EPERM`. The transport closes,
  refresh closure settles, the waiting Board read receives its existing
  `timed-out` cancellation, and the server emits no uncaught error.
- With a live owned group that refuses a signal, the owning operation can
  observe the original permission failure.
