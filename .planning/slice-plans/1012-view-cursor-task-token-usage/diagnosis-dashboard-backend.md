# Diagnosis: dashboard-backend

Identity: SEED-360#view-cursor-task-token-usage
Failed SHA: de949fe7718af74aa2d90bd7991c02c2989e4ecc
Branch: cursor/view-token-usage-for-dashboard-launched-cursor-t
Run: https://github.com/terryyin/open-dough/actions/runs/51587813105
Attempt: 1
Job: dashboard-backend (159445460902)
Failed step: Run Dashboard Backend Tests
Observer: /tmp/dough-ci-501/watch-CgRnWm

## Failure signature

CI job `dashboard-backend` failed on registered slice 1 revision
`de949fe7718af74aa2d90bd7991c02c2989e4ecc`. GitHub job logs stayed unavailable
(`gh failed`). Local reproduction at that HEAD recovered one failing test:

`dashboard/backend-tests/usage-history/earlier-store-conversion.spec.ts`
`a page removal that fails leaves the complete document readable, and the next write removes the directory without changing the document`

`readUsageHistory(store)` was not equal to `before` after a CLI import whose
page removal failed. The stored history gained
`native-source-unavailable` for `<home>/.grok/agent-host/projects`.

## Parked changes

Slice 2 unfinished work is stashed for this repair:
record `/var/folders/65/16p4k5qj42qg7l46k2j0nhj40000gn/T/dough-ci-repair-stash-s7c2Ur/record.json`
OID `89ffeaef2a8f3ab631125ba0ca09d475f996d4fd`.
Parked paths: usage import/scan/records, GraphBuild usage reader and spec,
MakeMe builders. HEAD is the failed slice 1 revision.

## Attribution

This execution published `de949fe` (“Admit GraphBuild launches into usage
records.”). Slice 1 admitted host `cursor` into usage records, retained
launches, recovered transcripts, and import roots. Local slice 1 proof covered
retained-usage, recovered-tasks, token-index, cursor-retained-usage, and
agent-effort selection. Full `dashboard-backend` was not run locally.

## Round 1

Status: starting. Cause unknown. Next experiment: recover the failing test
names and reproduce locally on this Mac at HEAD `de949fe`.
Hypothesis: a backend consumer still assumes usage hosts are only Codex and
Claude after slice 1 admitted `cursor`. Stopping count: one focused
reproduction of the named failing tests, then the dashboard-backend suite only
if focused names cannot be recovered.

### Diagnostic retry

`node .agents/skills/dough-execute-plan/scripts/ci-github-diagnostic.mjs failure terryyin/open-dough 51587813105 1`
still reports inventory incomplete: job `dashboard-backend` (`159445460902`)
log unavailable (`gh failed`). No failing test name recovered from GitHub.

### Full-suite recovery

Hypothesis: the CI failure is a dashboard-backend assertion or timeout caused
by slice 1 admitting host `cursor` into usage records, retained launches,
recovered transcripts, and import roots, while some backend readers still
assume Codex and Claude only. Stopping count: one local full
`test:dashboard:backend` run on this Mac at HEAD `de949fe`, AC power, to
recover the failing names. Then one focused reproduction of those names.

### Full-suite recovery result

Run record: `ci-repair-dashboard-backend-full-recover.log.run.json`, exit 1,
HEAD `de949fe`, uncommitted diagnosis only. 1 failed | 2620 passed | 1 skipped.

Failing test:
`dashboard/backend-tests/usage-history/earlier-store-conversion.spec.ts:145`
`a page removal that fails leaves the complete document readable, and the next write removes the directory without changing the document`

Assertion: `expect(await readUsageHistory(store)).toEqual(before)` at line 165.
Received extra gap:
`native-source-unavailable` for
`<isolated-home>/.grok/agent-host/projects`.

Leading hypothesis: `importFailure` runs the CLI importer with only
`--codex-root`. Slice 1 made that CLI default `cursorRoots` to
`cursorUsageRoots(home)`. The conversion spec's programmatic `importOptions`
align `claudeRoots` with `claudeUsageRoots(home)` but omit `cursorRoots`, so
`before` has no GraphBuild missing-root gap. The failed page-removal CLI
import still writes the converted document and records the extra gap.

Next: one focused reproduction of `usage-history/earlier-store-conversion`
before any product or test edit. Stopping count: 1.

### Focused reproduction before the fix

Run record: `ci-repair-dashboard-backend-focused-before.log.run.json`, exit 1.
Same signature: 1 failed | 3 passed. Extra gap
`native-source-unavailable` for the isolated home's
`.grok/agent-host/projects`. Cause confirmed by that reproduction.

### Repair

Align the conversion spec's programmatic import with the CLI default
GraphBuild transcript roots, matching the existing Claude root alignment.
`importFailure` now forwards `claudeRoots` and `cursorRoots` so the CLI
import uses the same roots as the options.

Focused proof after the fix:
`ci-repair-dashboard-backend-focused-after.log.run.json`, exit 0, 16 tests.
The previously failing page-removal case passed. Slice 1 cases stayed green:
retained GraphBuild launch, recovered `host: cursor` transcript, and
`GET tool=cursor` still 400.

### Full-suite proof after the fix

Hypothesis: the only dashboard-backend failure on this revision was that
conversion mismatch, so the full suite now passes. Stopping count: 1.

Result: `ci-repair-dashboard-backend-full-after.log.run.json`, exit 0.
686 files passed | 1 skipped; 2621 tests passed | 1 skipped. The previously
failing page-removal case passed. Slice 1 GraphBuild admission and
`GET tool=cursor` 400 stayed green.

Round 1 complete. Cause confirmed and repaired. Cumulative active minutes
from the clock at the last status after proof: 2.6.
