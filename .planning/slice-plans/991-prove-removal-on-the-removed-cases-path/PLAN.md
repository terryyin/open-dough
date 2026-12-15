# Prove a test removal on the removed case's own path

**Identity:** SEED-010#prove-a-removal-on-the-removed-cases-path

**Source:** [Prove a test removal on the removed case's own path](../../seeds/SEED-010-learn-from-execution-retrospectives.md#prove-a-removal-on-the-removed-cases-path)

## Goal and scope

Keep a developer's ability to catch a specific regression when a test or
guard is removed as covered. Change the shared guidance for carrying and
accepting that claim through optimization and execution. Preserve proposal
selection, read-only ratings and ordinary measurement. No mutation tooling,
changes to the example projects' tests, or changes to installed copies.

## Decisive premises

Guidance walk in the preparation checkout at `9557b454d`, using the
[ODF-627 cases](../../../docs/maintainer/findings/ODF-627.md) as inputs.
These are decisions under the current instructions, without rerunning either
project's historical execution.

| Operation | Observed result |
| --- | --- |
| Follow `dough-test-optimization` from family investigation through tactic 5, experiment and verification. Offer a no-policy survivor failing when all exact passes are refused. | The brief can name the survivor and report a failed assertion without isolating the unsupported policy. Tactic 5 calls for a fault only when uncertain. Verification asks for replacement proof but leaves this distinction unresolved. |
| Apply `dough-execute-plan` delegation, return report and wrap-up to a guard drop and the inherited failure claim. | All three consume “Choose proof from the changed effect” in `dough-story-refinement/references/executable-proof.md`. Acceptance already rejects titles alone. No row requires the guard fault's actual result or an inherited-path failure before crediting the survivor. |
| Run the local gate below in this checkout. | Passed with Homebrew Bash 5. The link test rejects an undeclared target in its own fixture and accepts it once shipped. It checks files only. The walk owns the decision and link destinations. |

## Current decisions

- Under [ADR 0006](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md),
  give the shared proof table one removal rule. Link it from optimization
  tactics and the experiment handoff under `Distribution/src/skills/`.
  Reuse the existing brief, report and acceptance comparison for both
  planned and planless work. Keep the arrangement and observation in the
  existing proof record for each credited removal.
- Reuse the distinction in [Intent Coverage](../../../Distribution/src/skills/dough-intent-coverage/SKILL.md#run-and-restore)
  between a fault taking effect on the intended path and a maintained
  assertion catching it. Preserve that separate review's invocation and
  reporting boundaries. The removal decision belongs before delivery.
- Follow [Make production code directly testable instead of growing test support](../../NORTH-STAR.md#make-production-code-directly-testable-instead-of-growing-test-support)
  by keeping distinguishing inputs and assertions visible. This guidance
  change needs no test helper or host adaptation.

## Ordered slices

### 1. Accept a survivor only when it catches the removed case's regression

Type: Behavior
Status: done

Behavior: An audit proposes a redundant case or execution credits remaining
coverage → carry the distinguishing setup and outcome into the proof request
→ accept the claim only on an observed failure of the named survivor caused
by a reversible product fault specific to that distinction. Where proof is
missing, identify the missing observation and withhold the dependent removal.

Proof: Follow the [behavior review](../../../.agents/skills/author-open-dough-skills/SKILL.md#behavior-review)
under [ADR 0005](../../../docs/adrs/0005-cross-tool-validation-accepted.md).
Walk the changed guidance from each entry below. Record the brief, returned
evidence and coordinator decision for these variants of the same claim.

1. Start at optimization discovery with an exact pass under an unsupported
   policy. Leave the recommendation and rating intact without editing.
   In the experiment and delegated brief require a fault that refuses that
   arrangement alone. Return a failure on the no-policy path under a blanket
   refusal. Require a targeted check instead. With that check green for the
   no-policy survivor, keep the original.
2. Change only the proposed survivor to one exercising the unsupported
   policy. Inspect a passing baseline, the same focused command failing
   its admission assertion under the targeted fault, and a restored pass.
   Accept and trace the case, fault and named failure to the retained proof.
   An unrelated failure or missing run leaves the claim unproved.
3. Enter directly at execution acceptance. With `provenInterval` still
   guarding, dropping `undiscovered` fails nothing. Return the unobserved
   late-failure claim. Offer an exact-only unread `CI_FAILURE` test for an
   inherited failure. Inspect setup and demand the inherited-path fault
   and observed catch before granting credit.

Local gate for linked guidance, with [project instructions](../../../AGENTS.md#failing-and-flaky-tests)
and the [failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in every brief and repair handoff. Run any long macOS checks fully awake
on AC under `caffeinate -s -i`.

```sh
npm run --silent lint -- --authored && PATH="/opt/homebrew/bin:$PATH" bash scripts/test.sh Distribution/tests/installation/payload-declaration-links.sh
```

Accepted proof (final text, gate exit 0). A fresh reader walked the changed
source guidance without seeing the plan or story; the second round repeated
the affected situations after wording changes.

| Variant | Returned evidence | Decision reached |
| --- | --- | --- |
| 1. Survivor sets no policy | Audit rating only | Reported without edits; the brief requires refusing only exact passes with an unsupported policy |
| 1. Same survivor | Fails when every exact pass is refused | Returned; the removed case is restored |
| 1. Same survivor | Stays green under the targeted fault | Original case kept |
| 2. Survivor sets the unsupported policy | Baseline pass, admission assertion fails, restored pass | Accepted; arrangement, fault, assertion and pass retained. An import error or missing run stays unproved |
| 3. `undiscovered` dropped, nothing fails | `provenInterval` still guards | Late-failure claim returned; fault the outcome itself |
| 3. Exact-only `CI_FAILURE` test | Title match for an inherited failure | Returned; inherited-path fault and catch required |
| Controls | Prior proof of an unaffected behavior; removal of a third-party-only test | No fault owed |

Learning: the first wording applied to every removal and every retained case,
so both controls read as owing a fault. The trigger is now a case or guard
removed as covered elsewhere, or a path no recorded observation protects.
Delegation, return, acceptance and refactoring already consume the shared
table, so only test optimization needed new links.

Use normal execution refactoring, review and guarded delivery. At completion
record the actual response at [ODF-627](../../../docs/maintainer/findings/ODF-627.md)
and its containing release once known. Evaluate the next real redundancy
audit against the removals in its diff, checking each accepted removal for
the targeted fault and observed catch. Leave that field result pending
until observed.

## Plan review

Slice-plan refinement was unnecessary. One shared proof decision and its
walk fit one 15-minute slice. No remaining slice-specific concern was found.

## Execution complete

Product advice: no change. The delivered guidance meets the goal and examples.
The field result stays pending at ODF-627.
