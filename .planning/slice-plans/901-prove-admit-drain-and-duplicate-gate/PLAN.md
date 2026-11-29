# Prove admit, drain, and the duplicate gate from typed machine state

**Identity:** SEED-413#prove-admit-drain-and-duplicate-gate

**Source:** [Prove admit, drain, and the duplicate gate from typed machine state](../../seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-admit-drain-and-duplicate-gate)

Awaiting story refinement. Not ready for slice-plan refinement or execution.
The mapped slices below are provisional input from
[SEED-413#prove-launch-attempts-with-typed-state](https://github.com/terryyin/open-dough/blob/643a8517bac53415d0e966dfc5a7a25fa9b8efc3/.planning/seeds/SEED-413-renovate-dashboard-unit-tests.md#prove-launch-attempts-with-typed-state).
Do not execute them as written. Refinement has to re-cut the admit specs:
two passes spent the 15 active minutes reading and wrote nothing
(`storyOverruns` 6 on that story).

## Mapped slices

| Original slice | Promise | State |
| --- | --- | --- |
| 4. Admission reads kept start, notes, attachments, and kept attempts | `accept` and the notes file use `LaunchMachine` | Done. Published as `66960380`. Do not redo. |
| 5. Admit Starts from composed kept state | Five specs that call `accept` | Not done. The six-spec and five-spec attempts wrote nothing. `agent-launch-acceptance-kept-first` still calls `attemptRun`, which reads `executionCheckout` and the module `keepAttempt`. |
| 6. List kept attempts from the same machine | `attempts()` reads `machine.attempts.keptAttempts()`; convert `agent-launch-acceptance.spec.ts` | Not done. `agent-launch-follow-up-cross-server` also depends on this read, inside `acceptLaunchRequest`. |
| 7. Replaceable start | Start service on `AttemptRunServices` | Not done. The landed sibling's `AttemptRunServices.command` sits beneath it. |
| 8. Settlement and drain share the machine | Thread settlement, reconciliation, verification, and `attemptRun` | Not done. |
| 9. Continue through admission and the attempt run | `agent-launch-continuation-interrupted` and `agent-launch-uncertain-continuation` | Not done. These are the Continue specs the predecessor did not prove. |
| 10. Drain and settle from composed state | Drain refuses until the outcome is kept | Not done. |
| 11. Duplicate-start gate | Held start, one native launch, default timeout | Not done. Owns the plan 857 comparison that remains after the three proved Continue specs. |

The predecessor's MakeMe load repair `f6eef0b1` keeps `storyNotes` off the
import graph until the composed machine calls it. Keep that.
