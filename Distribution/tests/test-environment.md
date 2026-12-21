# Check environment


The runner gives every check, in the whole suite or a chosen run alike, the
environment in `scripts/test-environment.bash`, before any check starts:

- **Bash 5 or newer, first on `PATH`.** macOS's Bash 3.2 can silently ignore
  failing `[[ ... ]]` assertions under `set -e`, and the runner times checks
  with Bash 5's `EPOCHREALTIME`. Checks launch `bash` through `PATH`, so the
  runner refuses an older `bash` there even when a newer one started it; put a
  current Bash's bin directory first, for example
  `PATH="/path/to/current-bash/bin:$PATH" npm test`. This is a contributor
  requirement; the product installer still supports Bash 3.2.
- **CI's uncolored output.** `FORCE_COLOR` and `NO_COLOR` are unset, so a
  check that compares tool output, such as Node's assertion diffs, sees the
  same bytes as in CI.
- **No cloud host.** `CLAUDE_CODE_REMOTE`, `CODEX_CAAS_SESSION_ID` and
  `CODEX_ENVIRONMENT_ID` are unset, so checks give the same verdict inside a
  hosted session, where the start commands would refuse an ordinary start. A
  check of hosted work sets its own signal. The dashboard and E2E runners unset
  them too (`dashboard/test-support/support/disposableTestMachine.mjs`).
- **CI's Git state.** No global, system, or inherited configuration,
  identity or repository-location variables such as an alternate object
  store; automatic maintenance off, so no detached repack
  rewrites `.git/objects` while a check snapshots or removes a fixture (a push
  over Git's local transport drops these settings, so a fixture that copies a
  pushed-to bare remote turns maintenance off in that remote's own config); no
  identity or default branch, so a commit fails unless the check sets one (a
  shell fixture gets it from `Distribution/tests/helpers/release-fixture.bash`'s
  `configure_fixture_git`).
- **The developer-tool Git, started directly on macOS.** Apple's
  `/usr/bin/git` is a launcher that asks `xcrun` for the developer-tool Git on
  every call. When it is the caller's first `git` on `PATH`, that Git's
  directory goes on `PATH` immediately before `/usr/bin`, so a check's `git`
  is the same Git without the launcher. The directory's other developer tools
  come with it, which CI's Linux does not have. A `git` earlier on `PATH`
  still wins, and elsewhere `PATH` is the caller's
  (`Distribution/tests/test-runner/test-runner-git-executable.sh` proves it).
- **No GitHub request owner.** `DOUGH_GITHUB_REQUEST_OWNER_ROOT` names a
  root of the job's own that admits no owner, so a check whose processes ask
  GitHub (`Distribution/src/skills/dough-execute-plan/scripts/github-requests.mjs`) without
  naming a private root is answered by none, this machine's real one included,
  and fails with `Asked GitHub without a request owner root of its own.` Such
  a shell check gives those processes its own root and ends the owner there
  with `Distribution/tests/helpers/private-request-owner.bash`, a node test with
  `Distribution/tests/skills/dough-execute-plan/github-request-owner-test-fixtures.mjs`
  (`Distribution/tests/test-runner/test-runner-github-requests.sh` proves both).
- **One template store for the run.** `DOUGH_REPOSITORY_TEMPLATE_STORE` names a
  directory of the run's own, removed with it, where the first process to
  need a described repository builds its read-only template and every other
  process copies that one
  (`Distribution/tests/support/repository-template-store.mjs`). A process
  started without it builds its own templates
  (`Distribution/tests/test-runner/test-runner-template-store.sh` proves the
  store, `Distribution/tests/support/repository-template-store.test.mjs` the
  sharing).
- **Chosen checks follow the same rules**, silence included
  (`Distribution/tests/test-runner/test-runner-selection.sh` proves a chosen run).

Run named checks through `npm test -- Distribution/tests/<group>/<name>.sh`.
For check-specific options such as paid runs and inventories, invoke the
[native ADR-awareness wrappers](adr-awareness/native-adr-awareness-wrappers.md)
or the [native publication checks](git-publication/native-publication.md)
directly, with Bash 5 first on `PATH`. CI's Bash can be older than a local
one and behave differently inside traps (before Bash 5.3 a bare `return` in a
function called from a trap takes the interrupted command's status).

### Reproducing CI's platform

Use the [container diagnostic helper](ci/ci-container.md) when a check fails only
on CI or needs CI's Bash and Git. Ordinary checks stay native.

### Repeating CI on one revision

When a check passes and fails on CI without a code change, run CI itself on
that revision repeatedly and count what failed:

```sh
bash scripts/ci-repeat.sh 20            # the current branch, 20 times
bash scripts/ci-repeat.sh 5 some-branch # another pushed ref
```

It dispatches `ci.yml` unchanged on the ref's revision through `gh`, at most
two at a time, and counts only its own runs, naming each failing dashboard spec
location and other failed job with its failed-repetition count; it exits 0 only
when every repetition passed. Each also runs `lint` and `test`, so run it on
demand only. Its header lists its settings; `Distribution/tests/ci/ci-repeat.sh` proves it.

A dashboard failure on unchanged code, on CI or locally, is likewise a defect
to find and fix, not a reason to rerun until green. To repeat a browser test
group on this machine, idle, under load, or from a fresh worktree, use
`scripts/browser-group-repeat.sh`, whose header describes it;
`dashboard/test-support/support/quietReporter.ts` says where a failed run keeps its
report and traces.
