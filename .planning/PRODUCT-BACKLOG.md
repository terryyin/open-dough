# Product backlog

## Near-future direction

Help developers keep product intent clear, organized, and protected as a story
changes the product. Focus on reviewing how well a newly developed story's
intent has been distilled into maintained high-level automated tests, what
protection those tests provide, and what behavioral and test complexity the
change introduces.

Make a story's intent reviewable in context: test source expresses expected
behavior as Purpose, while CI proof shows observed results and the cost of
running the tests. Help developers decide what intent or proof to clarify,
strengthen, simplify, or retain.

Discover and validate explainable ways to assess intent protection and
complexity, including AI-assisted judgment. Treat conventional code coverage as
supporting evidence. Judge success by whether these reviews help maintain
understandable intent and worthwhile protection at justified cost, including
the cost of the review itself, following the
[definition of improvement](../docs/adrs/0010-definition-of-improvement-accepted.md).

Use the [product intent review memorandum](../docs/product-intent-review-memorandum.md)
for the starting assessment criteria and longer-term direction. Domain models,
static types, written specifications, and assessment of whole-product intent
protection are later extensions; the immediate focus is automated tests and the
intent introduced or affected by a newly developed story.

## Taken

- [Verify saved baseline reuse with one real candidate launch](seeds/SEED-464-optimize-distribution-test-feedback.md#prove-saved-baseline-reuse-once) — SEED-464#prove-saved-baseline-reuse-once ([plan](slice-plans/981-prove-saved-baseline-reuse-once/PLAN.md))
- [Verify installation and update rules on small real payloads](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-installation-at-the-payload-boundary) — SEED-464#verify-installation-at-the-payload-boundary ([plan](slice-plans/984-verify-installation-and-update-rules-on-small-real-payloads/PLAN.md))
- [Remove redundant Distribution checks](seeds/SEED-464-optimize-distribution-test-feedback.md#remove-redundant-distribution-checks) — SEED-464#remove-redundant-distribution-checks ([plan](slice-plans/985-remove-redundant-distribution-checks/PLAN.md))

## Backlog list

- [Verify update decisions against small recorded baselines](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-update-decisions-against-recorded-baselines) — SEED-464#verify-update-decisions-against-recorded-baselines
- [Verify payload changes between small historical releases](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-payload-changes-between-small-releases) — SEED-464#verify-payload-changes-between-small-releases
- [Verify host hook registration at its owner](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-host-hook-registration-at-its-owner) — SEED-464#verify-host-hook-registration-at-its-owner
- [Verify release selection and one complete install and update](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-release-selection-and-one-complete-update) — SEED-464#verify-release-selection-and-one-complete-update
- [Verify publication decisions from observed Git state](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-publication-from-observed-git-state) — SEED-464#verify-publication-from-observed-git-state
- [Verify native guidance outcomes from retained session evidence](seeds/SEED-464-optimize-distribution-test-feedback.md#verify-native-guidance-from-session-evidence) — SEED-464#verify-native-guidance-from-session-evidence
- [Run Distribution tests in one fast CI job](seeds/SEED-464-optimize-distribution-test-feedback.md#merge-distribution-tests-into-one-ci-job) — SEED-464#merge-distribution-tests-into-one-ci-job
- [Prove the installed agreement-correction refusal](seeds/SEED-470-ad-hoc-work.md#prove-the-installed-agreement-correction-refusal) — SEED-470#prove-the-installed-agreement-correction-refusal
- [Learn from Spec Kit and Grill Me (research only)](seeds/SEED-453-learn-from-spec-kit-and-grill-me.md#learn-from-spec-kit-and-grill-me) — SEED-453#learn-from-spec-kit-and-grill-me
- [Start Cursor slices from complete Task briefs](seeds/SEED-345-session-token-efficiency.md#start-cursor-slices-from-complete-task-briefs) — SEED-345#start-cursor-slices-from-complete-task-briefs
- [Prefer E2E tests to drive development and optimize the retained suite before completion](seeds/SEED-365-e2e-development-and-test-optimization.md#drive-development-with-e2e-and-optimize-the-suite) — SEED-365#drive-development-with-e2e-and-optimize-the-suite
- [Limit first-layer test cases to ten lines](seeds/SEED-301-limit-first-layer-test-cases-to-ten-lines.md#limit-first-layer-test-cases-to-ten-lines) — SEED-301#limit-first-layer-test-cases-to-ten-lines
- [Run Open Dough tasks in the cloud](seeds/SEED-339-dashboard-cloud-agent-launches.md#run-open-dough-tasks-in-the-cloud) — SEED-339#run-open-dough-tasks-in-the-cloud
- [View token usage for dashboard-launched Cursor tasks](seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage) — SEED-360#view-cursor-task-token-usage
- [Reorder backlog stories in the dashboard](seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard) — SEED-386#reorder-backlog-stories-in-the-dashboard
- [Evaluate immediate submit and close](seeds/SEED-398-deferred-submit-and-close-follow-ups.md#evaluate-immediate-submit-and-close) — SEED-398#evaluate-immediate-submit-and-close
- [Publish the exact candidate from a moved workspace](seeds/SEED-464-optimize-distribution-test-feedback.md#publish-the-exact-candidate-from-a-moved-workspace) — SEED-464#publish-the-exact-candidate-from-a-moved-workspace
