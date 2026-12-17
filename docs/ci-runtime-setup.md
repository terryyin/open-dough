# Configure CI observation

Open Dough observes one push-triggered CI check for an execution. Use Node 20+
and Git. Configure the CI source in the project's `.planning/open-dough.json`.
Changes to those settings take effect when the next observer starts.

## Select a CI source

GitHub Actions is the default when the project omits `ciAdapter` or sets it to
`[]`. Provide authenticated `gh` with read access to the repository. To select
a different push-triggered workflow, set `ciWorkflow` to a nonempty string
holding its filename or numeric ID:

```json
{ "ciWorkflow": "checks.yaml" }
```

A nonempty `ciAdapter` argument array selects the project's
[CI command adapter](custom-ci/custom-ci.md). Ensure its runtime, endpoint
access and credentials work from the execution checkout.

## Declare integrated-state completion

Without a declaration, completion requires a result for the accepted
revision. Declare `integratedStateCompletion` only when the check validates the
whole snapshot. This lets a successful later snapshot on the same target
complete an earlier accepted revision it contains.

```json
{
  "integratedStateCompletion": {
    "check": "ci.yml",
    "context": "push",
    "jobs": ["test"]
  }
}
```

For GitHub Actions, `check` is the effective workflow selector and `context`
is the triggering event. Use the optional nonempty `jobs` array for jobs that
must run and could be skipped. Each named job must appear once and succeed in
the same attempt. Use the displayed name, including the matrix suffix when
applicable, such as `Unit (1/2)`. The workflow's success covers jobs and matrix
shards it ran.

A custom adapter supplies `check`, `context` and `branch` through its
[discovery contract](custom-ci/custom-ci.md#integrated-state-completion).
Omit `jobs` in this mode. A malformed declaration makes observation
unavailable.

## Declare an adapter's push exclusion

With `ciAdapter`, declare `ciPushExclusion` when the CI skips a push exactly
by one published workflow's push `paths-ignore`. A pushed revision that
changes only ignored paths then inherits from its nearest ancestor's attempt.

```json
{
  "ciPushExclusion": {
    "workflow": ".github/workflows/ci.yml",
    "check": "ci",
    "context": "push"
  }
}
```

`workflow` is that workflow's repository-relative path. `check` and `context`
match the adapter's [discovery](custom-ci/custom-ci.md#discover) answers. All
three are nonempty strings. Without `ciAdapter` the setting is ignored. A
malformed declaration makes observation unavailable.

## Set environment overrides

Set any overrides in the observer's environment and preserve them in tooling
wrappers. For a detached observer, the launcher and hooks need the same
absolute mailbox path.

| Variable | Purpose |
| --- | --- |
| `DOUGH_CI_WORKFLOW` | GitHub Actions only. Override `ciWorkflow` with a workflow filename or numeric ID. The default selector is `ci.yml`. |
| `DOUGH_CI_WORKFLOW_NAME` | GitHub Actions only. Optionally require the selected workflow's exact display name. A mismatch makes observation unavailable. |
| `DOUGH_CI_MAILBOX_ROOT` | Private shared mailbox directory. Defaults to `/tmp/dough-ci-$UID`. |
| `DOUGH_GITHUB_REQUEST_OWNER_ROOT` | GitHub Actions only. Private, writable directory allowing observers and dashboards with the same `gh` host and login to share rate-limit state. Defaults to `/tmp/dough-github-requests-$UID`. An unwritable directory prevents GitHub requests. |

## Plan for observation limits

The observer runs for up to eight hours. A request has a 20-second timeout,
and three consecutive observation errors end coverage. GitHub rate-limit
holds suspend requests until the directed time within the original budget
without counting as observation errors.

Registration requests an immediate check. Ordinary polls are 30 seconds apart.
GitHub Actions discovery reads up to 100 runs at startup and 20 per later poll
and retains unfinished attempts it already saw. Use these limits to assess
coverage for high-volume branches.

## Install the notification bridge

Installation and ordinary updates register the bundled CI notification hooks in
`.cursor/hooks.json` and `.claude/settings.json`, preserving unrelated settings.
Each uses the host's installed skill directory. Run the host on a POSIX system
with `ps` and signals, and put Node on the hooks' PATH. Enable hooks through the
host's normal workspace trust and permission controls. The agent probes the
bridge in its execution session before launching a detached observer.

Codex CI observation uses the yielded tool bridge. The installer's other
managed host hooks are described in [Installation and updates](installation-and-updates.md).
