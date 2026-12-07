# Start a plan's execution in the mode its plan decided

**Identity:** SEED-010#start-in-the-plans-trunk-mode

**Source:** [Start a plan's execution in the mode its plan decided](../../seeds/SEED-010-learn-from-execution-retrospectives.md#start-in-the-plans-trunk-mode)

## Goal and scope

A normal Dashboard Start of a Ready story publishes its Take in the mode
the selected published plan decided, with the same mode in the established
start. Without a decision it uses Story Branch Mode as today. Explicit
contradictions stop before a new Take; retrying an accepted claim preserves
its actual mode. Preserve the seed's examples and exclusions: no new mode
picker, no mode conversion of Taken work, no change to one-shot, ad hoc or
planless defaults.

## Current decisions

- [ADR 0008 — Project dashboard domain and architecture](../../../docs/adrs/0008-project-dashboard-domain-and-architecture-accepted.md):
  the workflow owns the claim and its published mode; the Dashboard's launch
  record and established handoff reflect that fact. Trunk Mode has no remote
  story branch. Keep readiness independent of the mode.
- [ADR 0002 — Software development lifecycle principles](../../../docs/adrs/0002-software-development-lifecycle-principles-accepted.md)
  and [ADR 0001 — Ubiquitous language](../../../docs/adrs/0001-ubiquitous-language-accepted.md):
  use the same two execution modes from plan through start, assignment and
  publication, not a new workflow or persisted mode on the story.
- PFE: reuse `readPublishedExecutionSource` and its existing plan selection,
  readiness, claim provenance and recheck in `execution-start-source.mjs`.
  It already reads the selected plan from fetched trunk; canonical plan-homed
  work uses the selected home. Resolve the declared mode there, not by
  reading Markdown independently in the Dashboard or a local checkout.
  Reuse the existing agent profile, claim, receipt and established-start
  formatter. Neither a plan mention in a slice nor a stale local draft
  establishes a mode. Recognize affirmative decisions under Current decisions,
  including the observed prose forms; do not treat a rationale mentioning
  the other mode or quoted command examples as a contradictory decision.
  Clear existing wording suffices; don't require migration of historical plans.
- Automatic selection is a start request, not a third execution mode.
  The installed command chooses the actual mode before claim creation.
  For already accepted or retained claims, the recorded claim/candidate
  profile owns the mode (reuse the claim profile reader in
  `execution-start-agent.mjs`); a new source decision cannot switch a claim
  during retry. Continue using the same source-change and ownership checks.
  Do not infer mode from local branch names.
- New Dashboard and corresponding installed command negotiate the supported
  plan-selection request through the existing installed-skill capability
  boundary (`executionStartCommands.ts`); no unconditional new argument to
  an older installation. Legacy receipts may omit mode and retain their
  explicit invocation mode; a capable automatic start must report a concrete
  mode, never silently substitute Story Branch Mode. No host-specific parser.
- [ADR 0005 — Native validation and A/B testing](../../../docs/adrs/0005-cross-tool-validation-accepted.md)
  and [ADR 0006 — Write skills for executing agents](../../../docs/adrs/0006-write-skills-for-executing-agents-accepted.md):
  use one installed script/formatter contract for the supported hosts;
  evaluate the changed shared guidance by its representative invocation and
  conflict behavior. No North Star topic bears on this change; the Dashboard
  UX/UI North Star's remaining topics concern spatial presentation and review.

## Decisive premises

Observed in this owned checkout at `6153678408662cf284878cebbc4db5d76caa597b`,
2026-12-07, Node 24.21.0; isolated private origins only.

| Premise | Consuming operation and observed result |
| --- | --- |
| Published plan selection and the mismatch really reach the Dashboard's Take. | Temporarily changed the existing `queued-repository.mjs` fixture's plan to include `## Current decisions` and “Execute in Trunk Mode (`--trunk`): slice 2 observes trunk.” before the fixture computes Ready. With the checkout's dependencies temporarily linked, `caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-start.spec.ts` passed all 4 cases: both real installed starts still assert Story Branch Mode in the published profile, existing remote story branch at the Take, and established/stored handoff. Thus the desired Trunk Mode assertion would discriminate the defect. Restored fixture and dependency link. |
| Existing CLI supports both real publication modes and currently ignores a conflicting decision. | Inline Node ESM observation using `queuedReadyRepository({files:{".planning/slice-plans/A/PLAN.md": <plan with Current decisions / Execute in Trunk Mode (--trunk)>}})`, `materializeRepository` and `startCliResult(repo, mode)` with fresh private origin each time. Both `trunk` and `story-branch` returned code 0, status published and selected plan A; `git ls-remote --heads origin` showed only main for trunk and main plus exec/story-branch at the accepted SHA for the contradiction. This is the actual CLI invocation including workspace and publication authority; fixture cleanup ran. |
| Default and recovery launch route works through the same real installed command and store. | Unmodified fixture, dependencies temporarily linked: `caffeinate -s -i npm run --silent test:dashboard:backend -- dashboard/backend-tests/launches/agent-launch-start.spec.ts dashboard/backend-tests/launches/agent-launch-start-lost.spec.ts dashboard/backend-tests/launches/agent-launch-start-resume.spec.ts` passed 9 cases (three files), including the original branch/worktree reconstructed after lost result, recovery SHA resume and one Take. Link removed. New Trunk Mode recovery observations belong to slices 2–3. |
| Actual historical plan wording varies but declares one decision. | ODF-551's archived plans: 920 at `3b29a7e6a48618a6994c408d5400e913e92589af`: “**Trunk Mode (`--trunk`).** The capture must reach trunk”; 947 at `07f26377752b263f4d13e0cec7ac4a64a667bd1b`: “Execution runs in Trunk Mode (`--trunk`)”; 975 at `9c64b225aac8ab981db035981de7ab3045f8b625`: “This plan uses Trunk Mode (`--trunk`)”. The selected plan decision, not arbitrary token occurrences, is the consuming input. Use these forms in the regression cases. |

## Ordered slices

### 1. A conflicting new claim stops before publication

Type: Behavior
Status: done

Behavior: a queued Ready story's published plan chooses Trunk Mode and
the request explicitly chooses Story Branch Mode → real execution-start
command refuses with the decided and requested modes and guidance to start
in the plan's mode or revise/publish the plan → origin refs and profiles
are unchanged, no claim or native launch. An explicit matching mode succeeds;
a plan without a decision preserves the existing explicit/default behavior.

Proof: extend the real CLI journey at
`Distribution/tests/skills/dough-execute-plan/workspace-publication-startup-plan-links.test.mjs`
(or a cohesive neighboring startup test file). Assert actual bare-origin
refs/profiles and the result; decision text from published plan wins over
a dirty local copy, and checkpoint text alone does not select a mode.
Cover the historical wording above and canonical plan-home path using the
existing source reader fixture, not a second Markdown interpreter. Keep
owned-claim and retained-candidate paths from changing mode on a retry.
Run the source reader, plan links, readiness and startup recovery consumers.

An interim Dashboard launch with the old explicit Story Branch request may
now refuse a trunk-decided plan, rather than publish the wrong mode. This
safe refusal is replaced by slice 3's automatic request; no story is Taken
by it. No additional confirmation step is introduced.

Delivered: `plan-execution-mode.mjs` decides the mode from the published
plan's Current decisions (fences via `unfencedPlanLines`); the source reader
calls it only for a new planned Take, so owned claims and retained candidates
skip it. Refusal reuses `source-refused` with `decidedMode`/`requestedMode`
fields for slice 3 to surface. A plan affirming both modes decides none.
Proof: `plan-execution-mode.test.mjs`, the two CLI cases in
`workspace-publication-startup-plan-links.test.mjs`, the own-plan case in
`execution-source-own-plan.test.mjs`, plus source/start/startup and payload
consumers.

### 2. The installed start selects and reports the decided mode

Type: Behavior
Status: done

Behavior: an authorized queued execution requests plan-based selection
→ the installed start reads the selected published plan and resolves its
mode or Story Branch default before the Take → the receipt and actual
claim profile agree, and only Story Branch Mode publishes a story branch.
The same claim can be resumed after an unpublished candidate or accepted
but lost result without reselecting a different mode. A source change
during fresh-claim publication remains subject to the existing recheck.

Proof: real CLI cases using `startCliResult` and the existing private
origin fixtures for automatic trunk/default selection, interrupted push,
and lost accepted result. Check one Take, exact origin refs/profile,
workspace and returned concrete mode including existing/resumed receipts.
Run the startup journey, claim, recovery, race, plan-link, source
eligibility and established-start tests. Keep the explicit mode contract
for admission, planless and one-shot callers; run their existing proof.
Update shared execute-plan startup and planner guidance to use plan-based
selection for unestablished planned work when no explicit mode was chosen
and stop on contradictions before a Take. An already-established start is
not silently switched; report a discovered disagreement before the first
slice, leaving the human the choice of remedy. Apply
[author-open-dough-skills](../../../.agents/skills/author-open-dough-skills/SKILL.md)
and its representative-use behavior review; edit Distribution source,
not installed managed copies.

Delivered: `--mode plan` is a tracked queued start request (admission and
one-shot refuse it). `selectedMode` in `execution-start-source.mjs` takes an
existing or retained claim's recorded profile mode (`claimMode`), else the
published plan decision, else Story Branch, before the Take; plan-selected
published, resumed and existing receipts carry `mode`. An `unpublished` stop
carries no mode, so Continue resends `--mode plan`. No capability marker was
added; slice 3 decides how the Dashboard recognizes the capability.
Guidance: execute-plan Take, established start, execution location,
slice-planning example.
Proof: `workspace-publication-startup-plan-mode.test.mjs` plus 41 startup,
recovery, admission, one-shot and payload consumers.

### 3. Dashboard starts and retries with the actual mode

Type: Behavior
Status: done

Behavior: developer clicks normal Start for a Ready trunk-decided plan
→ Dashboard invokes the selected installation's plan-aware start and
receives the concrete accepted mode → the established start, kept record,
formatted agent handoff and published Take all say Trunk Mode with no
remote story branch. With no decision the same journey still produces a
Story Branch. If a command result or native launch is lost, Continue
reuses the original claim and reports that same mode, not just its SHAs.

Proof: extend the real installed-start Dashboard Backend Test journey
`dashboard/backend-tests/launches/agent-launch-start.spec.ts` and its
lost/resume companions with the existing queued repository builder and
private origin, covering the complete published result, handoff and stored
record; use the actual installed formatter. Check the subsequent native
host handoff in the existing Codex/Cursor/Claude launch tests rather than
mocking the start outcome. A refusal must reach the existing launch
failure surface, no host invocation and no claim. Check older installed
script/formatter compatibility using the existing released/legacy
fixture path and old receipt shape; keep one-shot/ad hoc flows unchanged.
Use the one established-start schema for the accepted concrete modes;
review every consumer including serialized launch records/recovery,
host startup, and automatic starts.

Delivered: `selectsPlanMode` in `executionStartCommands.ts` (presence of the
installed `plan-execution-mode.mjs`) makes tracked starts send `--mode plan`;
older installations and one-shot keep `--mode story-branch`. A plan-selected
acceptance without `mode` is unreadable, never Story Branch. The established
start and kept record take the accepted mode (`launchRecord.ts` schema allows
both modes). Proof: Trunk and default cases in `agent-launch-start.spec.ts`,
trunk-decided lost/Continue cases in `agent-launch-start-lost.spec.ts`,
pinned v0.3.97 legacy case, and the launches/sessions/review backend and
frontend suites. Older-installation proof needs `pinnedRelease`; removing the
module from a current install crashes its importing start script.
Refactor: `dashboard/src/executionMode.ts` is the one mode schema for the
start result and launch record; the plan-request cases live in
`agent-launch-start-plan-mode.spec.ts` with the shared
`executionStartTest.ts` fixture. Named follow-up for wrap-up: the same union
is still defined in `storyCiComparison.ts`, `storyReviewContract.ts` and
`storyPublishedEndpointDerived.ts`.

## Execution complete

Product advice: no backlog change. Keep the seed's evaluation: record the
containing release at ODF-551 and observe the next Dashboard-started Trunk
Mode plans for mode questions, checkpoint landings or splits. Review findings
for wrap-up: (1) the execution-mode union is still defined separately in
`storyCiComparison.ts`, `storyReviewContract.ts` and
`storyPublishedEndpointDerived.ts` beside the new `executionMode.ts`, a small
optional consolidation; (2) unverified hypothesis: a `--mode plan` retry of an
existing claim whose commit added no execution profile falls back to Story
Branch Mode, since the plan decision is read only for new claims — reachable
only for claims without an agent profile. Process review is deferred into
wrap-up's intent coverage (the Continue spec moved to a trunk-decided
repository and two cases were relocated). CI for `66e459c` was pending at
review.

## Story obligations

### G1. Retry of a mode-deciding plan's claim is not yet observed
Reported: slice 1 — "there is no new test that retries with a mode-deciding plan. Slice 2's resume proof covers that."
Story clause: "reuse the original claim and workspace with Trunk Mode, not a new Story Branch Take"
Disposition: proved by slice 2: `workspace-publication-startup-plan-mode.test.mjs` interrupted-push and lost-accepted-result retries of a trunk-decided `--mode plan` claim return Trunk Mode, the same workspace and SHA, one Take and no remote story branch

### G2. Dashboard Start of a trunk-decided plan is refused until slice 3
Reported: slice 1 — "An interim Dashboard launch with the old explicit Story Branch request may now refuse a trunk-decided plan"
Story clause: "The normal Dashboard Start needs no second choice or confirmation."
Disposition: proved by slice 3: `agent-launch-start.spec.ts` "a normal Start of a trunk-decided plan takes it in Trunk Mode with no story branch" — default request, real installed start, Trunk profile, no remote story branch, established start and formatted handoff `- mode: trunk`, kept record equal

### G3. Native host launch specs observe only Story Branch handoffs
Reported: slice 3 — "no host spec asserts Trunk Mode. The handoff text does come from the same formatter the G2 case checks."
Story clause: "the established start names Trunk Mode so slices publish to trunk"
Disposition: no user cost "A developer starting a planned story from the Dashboard gets the execution mode its published plan decided": host launchers receive the installed formatter's text and no Dashboard host path reads `EstablishedStart.mode` (searched `dashboard/server`, `dashboard/src`); the G2 case observes that text names Trunk Mode

### G4. The Dashboard cannot reach the explicit contradiction refusal
Reported: slice 3 — "the script's own \"contradicts the plan\" refusal cannot happen from the Dashboard, because `--mode plan` never contradicts the plan."
Story clause: "an explicit conflicting new start choice is refused before publication"
Disposition: no user cost "A contradictory explicit choice is resolved before the Take, not after the claim.": the Dashboard makes no explicit choice on plan-capable installations; explicit CLI refusal is proved in slice 1's `workspace-publication-startup-plan-links.test.mjs`; an older installation keeps its explicit Story Branch request without the refusal module


## Proof and delivery

| Promise | Slice | Outside-in proof |
| --- | --- | --- |
| New explicit contradiction is stopped, no origin mutation; matching explicit mode and no decision preserved | 1 | CLI, source and profile/refs checks |
| Actual automatic mode is used and confirmed on first claim and recovery | 2 | real installed CLI claims, branches, receipt and retries |
| Start from Dashboard passes actual mode to the execution; default and Continue retain correct mode | 3 | real installed command through Dashboard launch/start, persisted record and host adapter |
| Mode resolution reads published selected source and preserves source/authority protections | 1–3 | local-draft, decision-section, canonical-plan, existing-claim and source-race cases |
| No new mode or default for one-shot/ad hoc, older installation compatibility | 2–3 | existing CLI and Dashboard start/admission/session-policy cases |

Local gates: use `PATH="/opt/homebrew/bin:$PATH"` (Bash 5), and for long
macOS checks run on an awake machine on AC under `caffeinate -s -i`, as
required by [AGENTS.md](../../../AGENTS.md). Focused proof starts with
`npm run --silent lint -- --authored &&` before the runner. Distribution
checks use `bash scripts/test.sh <selected test paths>`; Dashboard checks
use `npm run --silent test:dashboard:backend -- <selected specs>`.
Run `npm run typecheck:distribution` for changed distributed contracts
and `npm run typecheck:dashboard` for changed types/importers. Select
all effect consumers under [executable proof](../../../.agents/skills/dough-story-refinement/references/executable-proof.md),
including install/payload enumerators and identity/fixture guards if adding
a shipped module; don't narrow the consumer proof to the listed examples.
Run check-only lint on changed code and importers. Apply
[dough-makeme](../../../.agents/skills/dough-makeme/SKILL.md) and
[dough-page-objects](../../../.agents/skills/dough-page-objects/SKILL.md)
selection for authored tests. Apply the
[failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
in every slice, delegation and repair handoff.

Keep near-limit modules cohesive: `execution-start-operation.mjs` (244
lines) delegates mode/source resolution to the existing source boundary;
`startResult.ts` (243) and `launchRecord.ts` (249) should share an existing
mode contract or extract the cohesive result/context schema if the limit
would be crossed; preserve their callers and launch serialization tests.
No expected edit currently exceeds 250 lines; check actual authored files
before committing under the shared refactor gate.

At wrap-up record the actual response and containing release at ODF-551,
then observe the next Dashboard-started Trunk Mode plans under the seed's
evaluation; do not claim future field observations from synthetic tests.

## Plan review

Refinement was not needed: three bounded Behavior slices, with the safe
interim refusal explicitly replaced by the Dashboard integration; one
decision rule, one claim owner, one handoff. Shared source and existing
publication fixtures bound the work. Estimated 15 active minutes per
slice, excluding command runtime; no separate structure slice is needed.
This review found no remaining slice-specific concern.
