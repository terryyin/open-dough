# Platform use, update safety, and contributor checks

Use the [shared installation procedure](installation-and-updates.md#common-installation-flow)
before following the host-specific instructions below.

## Codex

The default platform is Codex; `--platform codex` is equivalent. Installation
writes the client payload under `.agents/skills/` and records the supplied
source and release in `.agents/skills/dough-update/SOURCE` then
`.agents/skills/dough-update/VERSION`. Open Dough's own tracked Codex
installation lives there too, separately from the distributable source.
See [Codex skill discovery](https://learn.chatgpt.com/docs/build-skills).

Start a fresh Codex session in the client project and invoke:

> $dough-update https://github.com/terryyin/open-dough.git

## Cursor

Cursor shares the client payload and records under `.agents/skills/` with
Codex. See
[Cursor skills](https://cursor.com/docs/skills). Start a fresh Cursor session in
the client project and invoke:

> /dough-update https://github.com/terryyin/open-dough.git

## Claude Code

Installation writes the client payload under `.claude/skills/` and records
the supplied source and release in `.claude/skills/dough-update/SOURCE` then
`.claude/skills/dough-update/VERSION`. See
[Claude Code skills](https://code.claude.com/docs/en/skills). Start a fresh
Claude Code session in the client project and invoke:

> /dough-update https://github.com/terryyin/open-dough.git

## Project findings maintenance

The same shared workflow is available as `$dough-triage-project-findings` in
Codex and `/dough-triage-project-findings` in Cursor and Claude Code after a
release containing it is installed. Start a fresh session in the project and
explicitly invoke it to maintain existing retrospective findings, follow adopted
fixes and queue up to three supported new improvement stories. Its invocation
includes committing and synchronizing that maintenance result to the established
origin target. Supply missing project record or publication context when needed.
Reading findings or completing a retrospective does not invoke maintenance.

## Updater safety contract

Ordinary updates of a recorded installation read that root's `SOURCE` and do
not require a URL. First installation takes a supplied cloneable repository
URL. Explicit `--force` uses the recorded SOURCE when present; otherwise it
takes a supplied `--url`. Never infer the client's Git remote or use a
working-tree helper. The updater:

1. Captures the client project before fetching.
2. Resolves the recorded or supplied source's highest numeric release tag,
   fetches its exact commit into a fresh temporary checkout, and validates
   matching `VERSION` and changelog metadata without falling back to a branch
   or lower release.
3. Records the actual source URL, tag, and exact commit.
4. Uses the running tool only as an entry-context hint, then verifies every
   existing native root and adds missing roots.
5. Validates the fetched installer against the release's client payload.
6. Checks every existing updater's `VERSION` record before fetching a
   baseline. Ordinary update supports latest and the immediately previous
   numeric release, when one exists. Older versions refuse before any
   installed-file writes and report the explicit `--force` reinstall option.
   The updater fetches each supported tagged baseline as data without
   executing it and compares the complete managed payload before skipping or
   replacing. Missing siblings are added. A conflicting source, newer root, or
   missing/edited/unverifiable managed root refuses the whole operation
   before writing. It does not infer the client remote or treat an
   existing destination as a clean first install.
   The baseline release's payload determines which paths were managed: a
   directory-format release delivered every file it shipped under
   `Distribution/src/skills/`, and a list-era release delivered only the files
   its installer listed, so a list-era release source file outside that list
   was not installed. Paths new in latest's payload must be absent locally
   before an ordinary update can add them; collisions are preserved and
   refused. An unreadable or unrecognized baseline payload format refuses
   comparison.
   Before writing, it also finds leftovers: installed files in each native root
   at paths that some release tag up to latest delivered and latest does not.
   The release tags at the recorded source supply each release's payload paths
   and file blob ids, fetched without file contents into the temporary apply
   copy; no installed manifest or checksum record is kept. A tag whose payload
   cannot be read contributes no paths. A leftover is unedited when its blob id
   equals the one a delivering release held at that path. An edited leftover,
   or release history that cannot be fetched, refuses the whole operation
   before writing, naming each root's edited files and pointing to explicit
   `--force`. Paths no release delivered, including `SOURCE` and `VERSION`,
   are never leftovers.
7. Verifies that all installed payload files byte-match the fetched sources in every
   native root and that distributable source, unrelated project files, and home
   guidance remain unchanged. Optional
   `.planning/open-dough.json` is unrelated project
   configuration: preserve its exact bytes when present, and do not create it
   when absent. See [Optional process-review preference](installation-and-updates.md#optional-process-review-preference).

An equal recorded version that still matches its recorded release produces no
installed-file writes. An unchanged installation at the previous release
advances to latest. After the installer succeeds, it removes unedited leftovers
and any directories that removal left empty. The result lists the removed files
per root. An equal recorded version removes no leftovers; the next update to a newer
release does. Ordinary update without a supplied URL refuses when the recorded
baseline cannot be established, including missing or malformed SOURCE or
VERSION, an unavailable tag or source, baseline metadata mismatch, and changed
or missing managed files, even when the recorded version equals latest. A
supplied-URL missing record still advances to the selected release. A newer
record refuses without a downgrade. A malformed VERSION is refused. Explicit `--force`
skips that comparison and replaces the selected installation with the
inspected latest payload, then `SOURCE` and `VERSION`, including edited,
incomplete, equal, or newer files. After that install it removes and lists
every leftover, edited or not; when release history cannot be fetched it warns
and removes none. It does not merge changes or commit
automatically. Review a resulting diff and start a fresh session in the same
tool to use replaced guidance.

## Contributor checks

To run all script tests from a source checkout, run `npm test` (requires npm) or
`bash scripts/test.sh`. No npm dependencies need to be installed. The runner
discovers all `.sh` files under `Distribution/tests/` and the `node --test` files matched by
the globs in `Distribution/tests/node-test-files`, and also runs a self-installation check;
it reports failure if any test fails.

GitHub Actions runs a lint job, split `npm test` jobs, and dashboard
browser-suite shard jobs on every push and
pull request, and can also be started manually. CI uses Node.js 24 and installs
the locked npm dependencies and shell lint tools. New shell tests under `Distribution/tests/`
run automatically without workflow changes. When adding another test framework,
include it in `npm test` so the same command remains the complete suite locally
and in CI.

For development checks, use Node.js 22.13+ or 24+ and install the locked
npm dependencies with `npm ci`. Install ShellCheck 0.11+ and shfmt 3.14+ on your
PATH as well (`brew install shellcheck shfmt` on macOS).

- `npm run lint` checks JavaScript with ESLint, code and JSON
  formatting with Prettier, and shell scripts with ShellCheck and shfmt.
  Its full-tree read-only checks run independently and every result contributes
  to the final status. ShellCheck retains each input's separate source context;
  shfmt checks its complete file set in one invocation.
  Formatting and staged-hook checks retain their serial ordering.
- `npm run format` applies ESLint fixes, Prettier formatting, ShellCheck's
  available patch fixes, and shfmt formatting only to tracked files whose index
  or working-tree content differs from `HEAD`, plus untracked files Git does not
  ignore. It skips deleted paths and drops ESLint- and Prettier-ignored files
  before choosing those tools. A Markdown-only or planning-only change needs no
  lint tools, including in a worktree without `node_modules`. It then rechecks
  the selected files and exits unsuccessfully with remaining findings if
  anything cannot be fixed automatically or a tool fails. Use
  `npm run format -- --all` to format and recheck the whole tree.
- `npm run lint -- --authored` lints the same file selection once, read-only,
  and writes nothing. It lists ESLint findings that carry an automatic fix as
  ones `npm run format` will fix, and fails on every finding without one.
  When the selection holds a JavaScript or TypeScript source, it also runs the
  pre-commit hook's `typecheck:dashboard` and `typecheck:distribution` and
  fails on their type errors. Delegated focused proof commands start with it.

A tracked Git pre-commit hook (`.githooks/pre-commit`) runs
`npm run lint -- --staged` and refuses a commit whose staged JavaScript,
TypeScript, JSON, or shell files fail lint or formatting, printing the findings
and the `npm run format` pointer. It only checks: it never fixes, restages, or
changes the index, and it checks each staged file's working-tree copy. Staged
paths that every applicable tool ignores, such as `.planning/` records, need no
tool, so a records-only commit works in a worktree without `node_modules`;
otherwise a missing tool is reported by name with `npm ci` as the remedy.
When the commit stages a JavaScript or TypeScript file and lint passes, the
hook then runs `npm run typecheck:dashboard` and `npm run typecheck:distribution`
and refuses the commit when either fails, printing the TypeScript diagnostics.
That catches a shared JavaScript module whose changed signature breaks a
dashboard consumer, whatever tests were run. Any staged script file triggers the whole typecheck, rather than a
list of fixture paths, so a module the dashboard newly imports is covered
without upkeep. A commit that stages no such file runs no typecheck, so a
records-only commit still needs no tool.
`npm ci` runs the `prepare` script, which sets the repository's `core.hooksPath`
to `.githooks` once. That setting is shared by the checkout and every worktree
of the repository, and each worktree runs the hook only when its revision
contains it. CI's `lint` job still checks every Git-listed file, and
`--no-verify` skips the hook.

JavaScript uses ESLint's recommended rules plus strict equality, brace, unused
argument, mutation, and unsafe-construct checks. [ShellCheck](https://github.com/koalaman/shellcheck)
enables every optional check and reports every severity; ESLint allows zero
warnings. Every check covers the same files: those Git tracks plus untracked
files Git does not ignore, so ignored build output, reports, and `.worktrees/`
copies at any depth are never checked, and a worktree is checked only when lint
runs inside it. Shell checks recognize `.sh`, `.bash`, `.ksh`, `.bats`, and
shell shebangs on extensionless files. JavaScript and JSON checks also skip
planning metadata and the paths `.prettierignore` names.
