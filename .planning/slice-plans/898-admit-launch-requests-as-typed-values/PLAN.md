# Admit Dashboard launch requests as typed values

**Identity:** SEED-413#admit-launch-requests-as-typed-values

**Source:** [Admit Dashboard launch requests as typed values](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#admit-launch-requests-as-typed-values)

## Goal and scope

Developers proving a Dashboard launch admission decision pass a typed launch
request and see that decision. Parsing is already typed
(`admittedLaunchRequest`). The rest of accept — known project, host, settings,
selected options and session policy — still reads the HTTP body inside
`launchRequest`.

- Export that rest as `acceptLaunchRequest(value: unknown)` from
  [agentLaunchAdmission.ts](../../../dashboard/server/agentLaunchAdmission.ts).
  `launchRequest` stays the adapter: `jsonBody`, then `acceptLaunchRequest`.
  Origin, method and content type stay where they are (`verifyLocalOrigin`,
  the POST check, `jsonBody`). The accept branch of `answer()` still dispatches
  only an admitted request and still reads the host and terminal-handoff
  headers.
- These specs call `acceptLaunchRequest` for the decision and build no socket
  for it. They keep the refusal wording, the absence of dispatch, and the
  checkout or native observation they already make:
  `launches/agent-launch-model-admission.spec.ts`,
  `launches/agent-launch-codex-options.spec.ts`,
  `sessions/agent-launch-session-refusal.spec.ts`, and the request-shape and
  unknown-project Starts in `launches/agent-launch-refusal.spec.ts` (including
  a JSON array). A decision that `answer()` used to return as
  `{ status, body: { error } }` is observed as the thrown `RefusedRequest`
  (`status` and `message`). The session-policy sentences stay the same.
- The refusal spec's cases whose observation is the HTTP status, a header, or
  the origin stay on `answer()`: another origin, no Origin, a cross-site mark,
  a foreign Host, a non-JSON body. Continue, session reads and attempt change
  reads in that spec stay on `answer()` too; they are not accept decisions.
- Exclusions: host-options catalog
  (`agent-launch-codex-catalog`), review, completion and terminal sockets.
  Landing admission already takes typed values. The start-pipeline specs,
  including `agent-launch-codex-lifetime`, stay with
  [their story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#start-launch-specs-without-the-start-pipeline).
  Typed attempt state stays with
  [its story](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-attempts-with-typed-state).
  Runner removal stays with
  [runner cutover](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#retire-legacy-dashboard-backend-runner).
  Do not remove a `HOME` stub or mounted configuration where the decision
  still reads the installation or the host's options. Add no test-support
  wrapper. Leave `admittedLaunchRequest`'s contract unchanged; follow-up specs
  already call it.
- Assumption: no launch E2E journey calls the accept decision except through
  the HTTP adapter, so this plan changes no E2E spec.

## Current decisions

- Follow the North Star topic
  [Make production code directly testable](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support):
  the accept decision is a production function, and the specs call it.
  [Design production code for testability](../../../.agents/skills/dough-post-change-refactor/references/refactor-checks.md#design-production-code-for-testability)
  is the same rule for a request handler: the adapter resolves the body and
  the handler takes the typed value. No new test-support wrapper.
- [ADR 0002](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  maps the launch request directly. `acceptLaunchRequest` is the rest of
  today's `launchRequest`, not a second admission model.
  [ADR 0010](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  judges this as the same four specs and the same refusals, with the decision
  cases no longer building a socket. It is not a runtime claim.
- PFE: landing admission already separates
  [admitLandingRequest](../../../dashboard/server/launchLandingAdmission.ts)
  from the HTTP read. Launch requests already parse through
  `admittedLaunchRequest`. Grow the accept decision on that function rather
  than a new request type. `jsonBody` and `verifyLocalOrigin` stay the adapter.

## Decisive premises

Observed in this preparation workspace at `dad0ac6df`, macOS, Node 24.21.0,
on 29 November 2026. This worktree has no `node_modules`. Imports resolved
from `/Users/terryyin/git/open-dough/node_modules`. `package.json` and
`package-lock.json` are identical between `dad0ac6df` and that checkout
(`505c7dbb8`), so the install cannot change the result. Load average just
before the run was 28.61, 29.80, 32.37. The command was:

```sh
env -u NO_COLOR -u FORCE_COLOR -u GIT_ALTERNATE_OBJECT_DIRECTORIES npm run --silent test:dashboard:backend -- \
  dashboard/backend-tests/launches/agent-launch-model-admission.spec.ts \
  dashboard/backend-tests/launches/agent-launch-refusal.spec.ts \
  dashboard/backend-tests/launches/agent-launch-codex-options.spec.ts \
  dashboard/backend-tests/sessions/agent-launch-session-refusal.spec.ts \
  --workers=1
```

The scratch moved `launchRequest`'s body to `acceptLaunchRequest` and pointed
the decision helpers at it. Wire cases in the refusal spec stayed on
`answer()`. All scratch edits were reverted. Afterward `git status` showed
only this story's seed.

| Premise | Observation | Result |
| --- | --- | --- |
| A typed accept call keeps the decision and wire outcomes | The scratch above, one worker, run started 09:43:27 | 49 of 49 passed in 59.12 s. Shape, unknown project, JSON array, model, effort, Codex option and session-policy refusals passed without a socket. The refusal spec's origin, content-type, Continue, session-read and change-read cases passed on `answer()`. Codex options still launched when the request was admitted. |
| The effort case discriminates the settings check | Same scratch, then `if (false &&` around the effort refusal in [launchSettingsAdmission.ts](../../../dashboard/server/launchSettingsAdmission.ts). Model spec only | The effort case resolved `{ kind: "failed", reason: "folder-not-found" }` instead of rejecting with status 400. The other 12 model cases passed. The guard was restored, then the whole scratch was reverted. |

## Ordered slices

### 1. Admit a launch request from a typed value

Type: Behavior
Status: planned
Estimate: 15 active minutes.

Pre-condition: a MakeMe launch request, or a value that is not one.
Trigger: accept admission.
Result: a malformed shape, an unknown project, an unsupported effort or model,
an uninstalled Codex option, or a session policy the installation cannot
establish is refused before dispatch, with the wording the spec already
checks. An admitted Codex refinement with no extra option still launches.
A Start from another origin, or one whose body is not JSON, is still refused
by the adapter before that decision.

Move the body of `launchRequest` to `acceptLaunchRequest` and leave the
one-line adapter. Point the four specs' decision helpers at it, as the
premise scratch did. Keep `answer()` for the refusal spec's wire cases and
for Continue, session reads and change reads.

Proof: the four specs pass, 49 cases, with the command in Decisive premises.
Skipping the effort check fails the effort case, as that table records.
`npm run typecheck:dashboard` passes. Revert any discrimination edit before
commit.

## Proof and local gate

From the checkout root, one worker. Run the long check on an awake macOS
machine on AC under `caffeinate -s -i`, per [AGENTS.md](../../../AGENTS.md).
The local gate is the four specs plus Dashboard typecheck. The HTTP callers
outside those specs still enter through `admitted` or `answer`, and
`launchRequest` still reads the body before the same decision, so the full
backend suite is not the gate. Apply the shared
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
to every failure and repair handoff.

```sh
proof=$(mktemp -d)
selection='(launches/agent-launch-(model-admission|refusal|codex-options)|sessions/agent-launch-session-refusal)\.spec\.ts$'
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u FORCE_COLOR -u NO_COLOR OPEN_DOUGH_DASHBOARD_BACKEND_PROOF_RECORD="$proof/admission.json" /usr/bin/time -p npm run test:dashboard:backend -- "$selection" --workers=1
npm run typecheck:dashboard
```

| Promise (seed key example) | Owning slice | Observation |
| --- | --- | --- |
| Effort `extreme` is refused before any Claude process, with the allowed efforts named, and no socket is built | 1 | `agent-launch-model-admission` effort case rejects with status 400 and that message; `claudeCalls()` is empty |
| One-shot automatic landing is refused after the session-policy script is removed; nothing is kept and the checkout is unchanged | 1 | `agent-launch-session-refusal` rejects with the existing sentences; the accept spy is unused; `originState` is unchanged |
| An empty identity, and an unknown project, are refused before dispatch | 1 | `agent-launch-refusal` typed cases reject with status 400 and 404; the accept spy is unused |
| Another origin is refused with 403, and a non-JSON body is refused, before the accept decision | 1 | Those `agent-launch-refusal` cases still go through `answer()` and keep their status assertions |
| `--explore` on a Codex refinement is refused before native creation; the same request with no extra option is admitted | 1 | `agent-launch-codex-options` rejects the option and model with status 400 and no native start, then the plain request launches |

## Preparation review

Slice-plan refinement was not needed: one behavior slice, one accept
decision, and one proof loop. No remaining slice-specific concern.
