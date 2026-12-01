# Make early Claude completion proof fast and reliable

**Identity:** SEED-341#simplify-remaining-session-tests

**Source:** [Make early Claude completion proof fast and reliable](../../seeds/SEED-341-simplify-session-tests.md#simplify-remaining-session-tests)

## Goal and scope

Give Dashboard maintainers clear, fast Node Vitest feedback on early Claude
completion and eliminate the repeated installed Take from its timed cases.
Preserve every distinct observation in `agent-completion-binding.spec.ts`,
including legacy binding. Keep the adjacent early deletion control. The other
session families, backend runner cutover, and general Git fixture redesign
are separate work.

## Current decisions

- [Directly testable production code](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  and [plain Vitest for unit tests](../../NORTH-STAR.md#plain-vitest-for-unit-tests-playwright-only-for-e2e)
  apply. Reuse `AttemptRunServices.command` and `makeMe.aStartCommand` at the
  typed installed-start boundary. `attemptRun`, `settleAttempt`, the Claude
  adapter, the production receiver, Recheck, and the private on-disk store
  supply the observations. Keep the synthetic `claude` executable and in-process
  installed reporting sender already used here. The native command, the typed
  start command, the receiver bridge, and the Done host stop are the existing
  substitutes for external effects. Add no support wrapper or new seam.
- [ADR 0002, Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0010, Definition of improvement](../../../docs/adrs/0010-definition-of-improvement-accepted.md)
  require a comparable measured gain with equivalent useful proof. Compare
  per-case timings under the same runner and worker count on a comparable host.
  Count fixture time and authored setup when judging the change. Preserve the
  default timeout and follow the
  [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md).
- Under [ADR 0008, Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md#durable-project-state-and-local-operational-state),
  remote Take and local reporting are distinct observations. Distribution
  retains real Take publication proof. This spec observes the adapter's actual
  instruction and the attempt and session records after production operations.
- Apply [test source selection](../../../.agents/skills/dough-execute-plan/references/test-entry-rules.md)
  before editing. The binding spec selects MakeMe. Use explicit named
  cases with essential facts visible. The file is 249 lines at baseline.
  Keep the cases and setup shorter in aggregate and keep the file within the
  repository's size check. If needed, split by normal confirmation and Recheck
  and keep controls beside their cases.

## Decisive premises

| Consumer and premise | Observation and result |
| --- | --- |
| Slice 1: repeated installed Take leaves too little headroom for the first-input scenario. | The [November 30 observation](https://github.com/terryyin/open-dough/blob/959559752d516b1d32a1691eff2c75a144c61076/.planning/seeds/SEED-341-simplify-session-tests.md#starting-evidence) records that case timing out at 5.4 s at load 37 and taking 1.5 s alone at load 27. On December 1 at `f5fee5dd7`, on the AC-powered preparation Mac with initial load about 4, the binding-only command below passed all six. The first-input, normal attention, Recheck attention, normal quiet, Recheck quiet, and legacy cases took 1,173, 1,000, 1,058, 1,018, 952, and 94 ms respectively. This baseline did not reproduce the high-load failure. |
| Slices 1–3: the existing typed start command keeps all six observations and reduces timed case cost. | In the same workspace and runner profile at `f5fee5dd7`, add only `command: makeMe.aStartCommand.please()` to the binding spec's `attemptRun` services and run the same binding-only selector. All six passed in 545, 523, 506, 348, 400, and 87 ms respectively. The actual first input, refusal, installed pending receipt, normal and Recheck binding, both stale writes, Done, and legacy assertions all ran. Timed case sum fell from 5.30 s to 2.41 s in this pair. The command still materializes a private worktree. The scratch edit was reverted byte for byte. High-load timings remain unmeasured for the substitute. |
| Slice 1: installed Take still has a proof that reads real remote state. | At `f5fee5dd7`, `caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR node --test --test-name-pattern 'installed startup publishes an isolated' Distribution/tests/skills/dough-execute-plan/workspace-publication.test.mjs` passed both Trunk and Story Branch cases. Each runs the installed start and reads the Taken entry, the linked plan, and the exact accepted revision from its isolated origin. |

Binding-only command used for both observations:

```sh
caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR \
  npm run test:dashboard:backend -- 'sessions/agent-completion-binding\.spec\.ts$' --workers=1 --reporter=verbose
```

## Ordered slices

### 1. The first Claude input identifies its installed reporter

Type: Behavior
Status: done
Estimate: 10 active minutes

An accepted story execution starts under the held Claude fixture. Its native
request contains the launch reference, actual installed reporting command,
and expected execution title, with the existing permission arguments. The
typed receiver refuses a submission claiming an unconfirmed native ID with
409. Use the measured typed start command for the shared held setup. Keep
the test waiting only for native dispatch and release it on every exit.

Proof: run the binding selector and compare the first-input and held case
timings with the baseline. Run the installed Take check above once for the
boundary change. The existing legacy case still reads the same receipt with
no Done mark. Keep the adjacent deletion test as an independent control.

Delivered: `heldLaunch` uses `makeMe.aStartCommand`; `afterEach` releases the
held Claude and awaits settlement on every exit. The `beforeAll` origin
preparation stays: removing it moved about 1.1 s of one-time preparation into
the first case. The dispatch poll is bounded at the default 5 s case timeout,
not `expect.poll`'s 1 s default, because the private workspace still runs real
Git. At load about 7, the gate's binding selector passed all six in 665, 618,
614, 500, 927 and 129 ms. The installed Take check passed both cases.

### 2. A report sent before native confirmation survives normal binding

Type: Behavior
Status: done
Estimate: 12 active minutes

An installed quiet completion or attention report from the held launch
gets `pending-native-session` for that launch alone. On normal settlement
the durable session receives the same receipt and stays open. Keep the
stale `updateRecord` and `bindRecord` checks and the separate developer
Mark as done action, with the receipt surviving each write and Done calling
the host once. Give each reporting outcome a named case. Keep the effect of
each stale write independently observable, including a premature Done mark.

Proof: the two named normal-settlement cases read the actual attempt and
session records through production readers. The sender result and saved
records supply independent observations of the same receipt.

Delivered: two named normal-settlement cases; `reportEarly` takes the
attention message, or none for a quiet completion. At load about 7 the binding
selector passed all six (quiet 570 ms, attention 599 ms). The file grew by 8
lines; slice 3 removes the remaining Recheck loop.

### 3. Recheck binds a report after uncertain settlement

Type: Behavior
Status: done
Estimate: 12 active minutes

An early quiet or attention report is retained while Claude's initial list
fails and the attempt settles uncertain. Restore listing and run production
`verifyLaunch`. It confirms the same native session and binds the same
receipt. Preserve the late-write and manual Done observations through this
path as well. Keep both outcomes explicit and remove the registration table
that mixed the two confirmation operations.

Proof: both named Recheck cases observe the uncertain outcome before
confirmation, then read the bound record and the preserved receipt from the
store after the existing native writes and Done. Run the final gate below.

Delivered: named Recheck cases reached 272 lines in one file, over the
250-line check, so the spec split as planned. The binding spec (69 lines)
holds first input, normal settlement and legacy. The new
`agent-completion-recheck-binding.spec.ts` (50 lines) holds both Recheck cases.
The shared held-launch fixture moved to
`dashboard/backend-tests/support/heldClaudeCompletion.ts` (214 lines), whose
setup function registers hooks like `statusJourney`. Aggregate lines grew to
333, the price of the size check. After refactoring, the widened gate
(`agent-completion-(binding|recheck-binding|early-recovery)`) passed 7 cases at
load about 5: first input 579, normal quiet 529, normal attention 557, legacy
157, early recovery 1,493, Recheck quiet 646 and Recheck attention 574 ms.
Held-case sum fell from 5.30 s at baseline to 2.89 s.

Named follow-up from refactoring: `agent-completion-early-recovery.spec.ts`
repeats most of this held-launch setup and still runs the installed Take with
a 30 s wait. It stayed unchanged here as the independent control.

## Proof ownership

| Promise | Owner | Observable proof |
| --- | --- | --- |
| Actual first input keeps title, reporting instructions and permission behavior; an unknown native ID is refused | 1 | Claude invocation and typed receiver result |
| The installed start really publishes Take | 1 | Unchanged Distribution tests read the accepted remote revision and Taken entry |
| Legacy receipt attaches while the session stays open | 1 | Unchanged Node Vitest case in the binding spec |
| Quiet and attention receipts are launch-only before ordinary binding; stale native writes and manual Done preserve them | 2 | Installed sender plus persisted launch and session observations in both normal cases |
| Quiet and attention receipts bind after uncertainty and remain preserved | 3 | Production Recheck and persisted session observations in both recovery cases |
| Deletion before settlement still refuses rebinding and later reporting | Final gate | Unchanged `agent-completion-early-recovery.spec.ts` |
| The simpler suite leaves headroom at the default timeout | 1 and final gate | Comparable one-worker per-case timings, plus the exact backend CI verdict after publication |

## Plan concerns

Slice-plan refinement was not needed. First input, normal settlement, and
Recheck each have a separate action and proof loop. They reuse one accepted
launch and receipt model. The observed typed start substitute keeps the
existing product and native seams. This review found no remaining blocker.

## Local gate

On a fully awake Mac on AC power, keep the focused backend check under
`caffeinate -s -i` ([AGENTS.md](../../../AGENTS.md)). Apply post-change
refactoring before publication. Record per-case times from the binding-only
run and keep the adjacent early deletion control in the final selection:

```sh
npm run --silent lint -- --authored && caffeinate -s -i env -u GIT_ALTERNATE_OBJECT_DIRECTORIES -u NO_COLOR -u FORCE_COLOR \
  npm run test:dashboard:backend -- 'sessions/agent-completion-(binding|early-recovery)\.spec\.ts$' --workers=1 --reporter=verbose
```

## Execution complete

Product advice: no change to queued priorities. All six original observations
survive at about 55% of their timed cost (held-case sum 5.30 s to 2.89 s at
load about 5). The plan's "shorter in aggregate" aim gave way to the 250-line
check: the spec files hold 119 lines and the shared fixture 214. That fixture
and `agent-completion-early-recovery.spec.ts` now hold two copies of the same
held Claude launch setup, and the control still runs the installed Take with a
30 s wait. Moving that control onto `heldClaudeCompletion()` and
`makeMe.aStartCommand` is the natural next candidate under SEED-341, once it no
longer needs to stay unchanged. High-load headroom rests on the pending backend
CI verdict for this branch.
