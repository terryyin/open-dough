---
id: SEED-010
status: active
planted: 2026-09-09
planted_during: Execution retrospective extraction follow-up
trigger_when: Improve empirical process control in Open Dough and selected client projects
scope: large
---

# SEED-010: Improve products and processes through observed outcomes

## Current context

Developers and maintainers use retrospectives and feedback maintenance to
connect observed problems to bounded responses and evaluate their effect after
release. The [archived research report](https://github.com/terryyin/open-dough/blob/1a1e22a0bc4f4e5231c9ad558f3fbd2b4fa16ac4/docs/maintainer/empirical-process-control-research.md)
includes the completed assessment of Doughnut's note-details disclosure.
Use [Maintain Feedback Cycle](../../.agents/skills/maintain-feedback-cycle/SKILL.md)
for combined project and shared maintenance or
[Collect Client Feedback](../../.agents/skills/collect-client-feedback/SKILL.md)
for shared maintenance alone. The
[response watch list](../../docs/maintainer/near-term-watch-list.md) tracks
outstanding observations.

The [execution retrospective](../../Distribution/src/skills/dough-execution-retrospective/SKILL.md)
and [project findings maintenance](../../Distribution/src/skills/dough-triage-project-findings/SKILL.md)
guidance own the delivered workflows. The broader feedback-loop proposal and
its decisions are recoverable from the
[original seed](https://github.com/terryyin/open-dough/blob/7cda80ffebcb3a190d1c71f80aec3e33b7e59f95/.planning/seeds/SEED-010-learn-from-execution-retrospectives.md).

## Separately pending lifecycle validation obligations

These obligations remain pending under the recorded release exceptions. This
section preserves their scope without creating another selected story or
assigning backlog priority. A future human selection can establish an
appropriate acceptance story.

- Retrospective findings remain useful and correctly attributed: local recording,
  recurrence without duplicate counting, qualified findings, project context,
  execution-release provenance, and preservation of adopted finding identities.
- Review selection and bounded logging behave as configured: independent process
  and product selection, preserved project preferences after update, bounded
  recording and replacement, and authorized product-to-backlog outcomes.
- Quick, planned, and oversized executions preserve attributable work and proof:
  entry authority, **Taken** handling, refactoring and delivery, remaining-work
  conversion, planless retrospective recovery, and ordinary planned recovery.
- Wrap-up closes supported execution contexts, handles absent retrospective
  advice, preserves active work and recoverability, and retires only disposable
  implementation direction.
- Planning and implementation guidance produces useful decisions: refinement and
  planning boundaries, cumulative design, whole-product correction and test
  review, simple domain rules, PFE reuse and changed assumptions, optional
  architectural thinking, and human resolution of conflicting direction.

Use representative native cases and justified reuse under
[ADR 0005](../../docs/adrs/0005-cross-tool-validation-accepted.md). Separate shared
integration proof from skill behavior; one tool's success does not prove another's.
Assess applicable evidence from 0.3.11 and ordinary released use before fresh
runs. Missing proof remains pending. Release exceptions do not mark these
obligations passed.

<a id="settle-records-only-completion-through-a-ci-adapter"></a>

### Settle a records-only completion tip through a CI adapter

**Identity:** SEED-010#settle-records-only-completion-through-a-ci-adapter
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/992-settle-records-only-completion-through-a-ci-adapter/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"d8112c3687b609e4ddde3f943ae6b0251990303cbe16dcc4bba3056aa9aa86b9","plan":"0d7130e92bf4252380d1993418aa652b0bcc1bd0d7f4d2df58e480ed1dbf4661"}}
```

**Goal.** A developer whose project's CI ignores planning records and is
observed through a configured `ciAdapter` sees the completion wait settle a
records-only execution-complete tip from its implementation ancestor's
result once the adapter reports that result. The wait does not run out its
ten-minute bound with the tip `undiscovered`.

**Evidence.** [ODF-600](../../docs/maintainer/findings/ODF-600.md#response-observation-2026-12-14):
`v0.3.122` let an excluded revision inherit CI status
(SEED-469#inherit-ci-status-through-skipped-commits). Pygardon installed it
on 2026-12-05. On 2026-12-09 its SEED-20261129 completion wait on the
records-only successor `cc1563a29` still timed out with that revision
`undiscovered` after ten minutes, delivering a real failure late. Eleven
earlier Open Dough executions (0.3.119–0.3.122) showed the same wait before
the response.

**Established cause (2026-12-14, at `65979c4bd`).** Exclusion inheritance
never reaches adapter-backed observation. Only the GitHub acquisition names
a push exclusion policy (`ci-runs.mjs`, `pushExclusionPolicy`); the command
acquisition (`ci-command-adapter.mjs`) names none, and
`excludedRevisionObserver` then inherits nothing. Pygardon's installation
carried the response's code from `96a90420a` (2026-12-05), so its 2026-12-09
timeout is this gap, not an older observer. Pygardon's CI controller skips a
push by the push `paths-ignore` of its `.github/workflows/ci.yml`
(`.planning/**`, `docs/**`), read with the same narrow rule as Open Dough's
reader, and its adapter names `check: pygardon-ci`, `context: push` and the
target branch on its attempts.

**Scope.**

- An adapter-backed project can declare, in `.planning/open-dough.json`,
  the published workflow file whose push `paths-ignore` its CI applies.
  With the declaration, the observer proves a registered revision's
  exclusion from Git as it does for a GitHub-observed project, and takes
  the ancestor's result from the adapter's attempts on the target branch.
- The completion wait, its receipt, and the effective coverage report the
  inherited result for an adapter-backed excluded tip as they do for a
  GitHub-observed one: a failure or success when the adapter reports it,
  pending while the ancestor's attempt runs.
- Required restriction: an adapter-backed project without the declaration
  inherits nothing, as today. The observer cannot know that another CI
  service honors a GitHub workflow's path filter; assuming it would let a
  tip settle green from its ancestor while that service still checks the
  tip itself.
- The proof rules of the GitHub path hold unchanged: an exact attempt at
  the tip keeps its own authority, and a merge, a covered or workflow
  change on any edge, an unsupported policy, or an unreadable fact leaves
  the tip on its exact path.
- The custom CI guidance documents the declaration and what the adapter's
  attempts must name for inheritance.
- Scope limits: projects keep their path filters and adapters, and the
  adapter request and response contract gains no operation. No new CI
  provider and no change to the ten-minute bound. Pygardon adds its
  declaration in its own repository after the release.

**Key examples.**

- Declared policy ignoring `.planning/**`; implementation revision A's
  adapter attempt fails; `.planning/**`-only execution-complete commit B is
  registered → the completion wait on B reports A's failure as inherited
  once the adapter reports it, not at the bound.
- Same history with A's attempt pending, then successful → the wait on B
  stays pending while A runs and settles with inherited success when A
  succeeds.
- Same history without the declaration → B stays `undiscovered`, as today.
- Declared policy; B also changes a path the policy covers → no
  inheritance; B waits for its own attempt.

**Evaluation.** Proof shows an adapter-backed excluded tip settling from its
ancestor's result. After release and Pygardon's declaration, the next
Pygardon closure with a records-only tip settles without a timeout.
Completion records the actual response and its containing release at
ODF-600.

<a id="prove-a-removal-on-the-removed-cases-path"></a>

### Prove a test removal on the removed case's own path

**Identity:** SEED-010#prove-a-removal-on-the-removed-cases-path
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/991-prove-removal-on-the-removed-cases-path/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"49d889579b0de09bb21937c01eb96b9e7dfb263a5e83e92c14bcfb397e4d93ea","plan":"7cdc7b03c466c338b92e54e62ac01434cee7c4861208b3b5aa66140c0a09d809"}}
```

**Goal.** Developers can shorten test runs or simplify guards without losing
the ability to detect a regression specific to the case they remove.

**Evidence.** [ODF-627](../../docs/maintainer/findings/ODF-627.md): two
executions on 0.3.122. In Pygardon SEED-20261129, one of 55 removals lost
protection: its survivor failed under a fault on the survivor's own path,
which the removed case's arrangement (a present, unsupported push policy)
never reached. Closure review caught it by sampling 10 removals, and the case
was restored at `a3ab5408c`. In Open Dough plan 994, two recorded protection
claims were wrong: one fault failed nothing, and one retained case was matched
by title only. Related: [ODF-592](../../docs/maintainer/findings/ODF-592.md),
where fault checks correctly refused removals.

**Scope.**

- A read-only redundancy audit can nominate a survivor. Carry the removed
  case's distinguishing setup and expected outcome into the experiment or
  delegated brief. A shared rule can fail while that particular regression
  still goes undetected.
- Before accepting each removal as covered, record the deliberate fault on
  that distinguishing path and the named survivor observed failing for that
  reason. Apply the same standard when execution credits a retained case or
  accepts a guard drop on that basis. Without that evidence, leave the
  protection claim open and keep the case or guard until proved.
- **Scope limits.** Keep proposal selection and read-only ratings unchanged.
  No new mutation tooling or repair of the projects in the findings.

**Key examples.**

- An exact CI pass admits with an unsupported push policy. The proposed
  survivor omits the policy. Breaking admission for every exact pass fails
  that survivor. Refuse the removal and try refusing only exact passes with
  the unsupported policy. If the survivor stays green, keep the case.
- With that same targeted fault, a retained test that sets the unsupported
  policy fails its admission assertion. After reverting the fault, it passes.
  Record the observation and accept that survivor as covering the removal.
- Dropping the `undiscovered` guard leaves `provenInterval` in force and
  no test fails. Do not credit the late-failure test. Likewise, a title
  about unread `CI_FAILURE` backed only by an exact failure cannot establish
  coverage for an inherited failure.

**Evaluation.** A guidance walk with Pygardon's arrangement refuses the
survivor-path fault and asks for a fault on the removed case's path. The next
real redundancy audit records that fault for each accepted removal. Completion
records the actual response and its containing release at ODF-627.

<a id="show-a-taken-story-no-session-holds"></a>

### Show a Taken story that no session holds

**Identity:** SEED-010#show-a-taken-story-no-session-holds
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/993-show-a-taken-story-that-no-session-holds/PLAN.md","assessment":"ready","reasons":[],"basis":{"document":"f9f08e21bd8679dff977b42db0116328c69374868bcb2f7b1a65e085f7b0d488","plan":"490afb057d2438bbfcc3981d5b6dd26052a9f1346c129f1f02ce8a7b4e78674c"}}
```

**Goal.** A developer looking at the Dashboard sees when a Taken story has
no running or kept session holding it, so a claim made inside another
story's launch does not sit idle unnoticed.

**Evidence.** [ODF-626](../../docs/maintainer/findings/ODF-626.md): Open
Dough session `bb370e93`, launched for SEED-010#start-in-the-plans-trunk-mode,
claimed and planned SEED-472 and then completed its launch with a reminder
that SEED-472 needed decisions. SEED-472 stayed Taken with no progress for
about 34 hours while main CI kept failing, until the developer asked who
owned it.

**Current behavior** (observed at `8730cdec6`). A Taken story's card lists
only the sessions this dashboard launched for that story's own identity. A
story claimed inside another story's launch, or whose sessions are all marked
Done, shows its owner and slice progress and nothing else: no cue and no
Start. The whole-story Follow up stays available.

**Scope.**

- A Taken story's card on the Board says so when this dashboard holds no
  session for it: no open session for the story, no kept start, and no
  startup under way. The cue reads as needing the developer, like the card's
  session attention line.
- The card says it only after this dashboard has read the machine's sessions.
- Where local Git finds a worktree holding the story's claim, the cue names
  that workspace and branch, as the claim's known origin. The owner facts the
  card already shows (agent, host, model) stay as they are.
- The cue leaves when a session for the story opens, including one started
  through Follow up, or when the story leaves Taken.
- Scope limits: no automatic resume, release or reassignment of the claim.
  No change to how sessions report completion. No link from the story to the
  launch that made the claim: neither the published profile nor the Take
  commit names a launch, so that origin is unknown to the Dashboard. The
  Agent roster stays a view of published profiles and gains no cue. No new
  count in the Sessions sidebar or banner.
- Boundary assumption: "here" is this dashboard's machine. A session started
  elsewhere, or from a terminal outside the Dashboard, is not seen, so the
  cue states what this dashboard holds, not that nobody is working.

**Key examples.**

- A launch for story A claims story B, plans it and is marked Done. Story B
  is Taken → its card says "No session here". Story A's card is unchanged.
- Story B has an open session, working or with an unread report → no cue;
  the session's own entry and attention line speak for it.
- This machine keeps a start of story B with no session → the card says
  "Started here, no session yet" and no cue.
- The machine's sessions are not yet read → no cue on any card.
- Story B's only session reported a quiet completion and was marked Done
  while B stays Taken → its card says "No session here".
- A local worktree `.worktrees/b` on branch `claude/b` holds story B's claim
  and B has no session → the cue also names that workspace and branch.
- The developer starts Follow up on story B and its session opens → the cue
  is gone.

**UI.** One line on the card where the kept-start note appears, styled as the
card's attention line: "No session here", followed where known by the
workspace and branch that hold the claim.

**Evaluation.** A Dashboard journey with a claim held by a completed launch
shows "No session here" on its card. The next such claim is noticed without the
developer asking who owns it. Completion records the actual response and its
containing release at ODF-626.

<a id="settle-the-frontend-spec-that-hung-in-ci"></a>

### Settle the frontend spec that hung in CI

**Identity:** SEED-010#settle-the-frontend-spec-that-hung-in-ci
```json dough-story-state
{"schemaVersion":1,"refinement":"refined","approach":"planned","plan":"../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md","assessment":"not-ready","reasons":["The cause is unproven: slice 1 waits for the \"Held at the deadline\" lines of the next natural hang, or for a developer to choose a hosted repeat hunt."],"basis":{"document":"2244e9983bd6543794207e43b66ef91047f13c8ddc72b9f76271fec17e908a7a","plan":"6488102697157e46729cb451ce38b998931cc03e05aca328629c9680102fc802"}}
```

**Goal.** A developer publishing to Open Dough no longer gets a red
`dashboard-frontend` job because
`recently-done-sessions-sidebar-three-lists-mount.spec.ts` stopped partway and
held the run to its deadline.

**Scope.** Prove what stopped the spec in run 49513321089, then repair that
cause while the spec keeps proving what it proves today. Read the next natural
hang's "Held at the deadline" lines first. The
[plan](../slice-plans/1011-settle-the-frontend-spec-that-hung-in-ci/PLAN.md)
holds the evidence. Excluded: retries, longer timeouts, and repairs of a cause
that is only guessed.
