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

- [Remove the redundant story review journeys](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-the-remaining-redundant-e2e-journeys) — SEED-478#remove-the-remaining-redundant-e2e-journeys ([plan](slice-plans/998-remove-redundant-story-review-journeys/PLAN.md))
- [Remove redundant agent launch journeys in Sessions](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-session-launch-journeys) — SEED-478#remove-redundant-session-launch-journeys ([plan](slice-plans/1000-remove-redundant-session-launch-journeys/PLAN.md))
- [Keep the Node group inside its run deadline](seeds/SEED-464-optimize-distribution-test-feedback.md#keep-the-node-group-inside-its-run-deadline) — SEED-464#keep-the-node-group-inside-its-run-deadline ([plan](slice-plans/997-keep-the-node-group-inside-its-run-deadline/PLAN.md))
- [Settle E2E waits before the retry back-off](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#settle-e2e-waits-before-the-retry-back-off) — SEED-478#settle-e2e-waits-before-the-retry-back-off ([plan](slice-plans/1001-settle-e2e-waits-before-the-retry-back-off/PLAN.md))

## Backlog list

- [Remove redundant launch dialog variants](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-launch-dialog-variants) — SEED-478#remove-redundant-launch-dialog-variants
- [Merge contained Cursor session journeys](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#merge-contained-cursor-session-journeys) — SEED-478#merge-contained-cursor-session-journeys
- [Remove redundant start recovery journeys](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#remove-redundant-start-recovery-journeys) — SEED-478#remove-redundant-start-recovery-journeys
- [Trim the production watcher chains](seeds/SEED-478-remove-the-remaining-redundant-e2e-journeys.md#trim-the-production-watcher-chains) — SEED-478#trim-the-production-watcher-chains
- [Split the agent profile script by responsibility](seeds/SEED-476-split-the-agent-profile-script-by-responsibility.md#split-the-agent-profile-script-by-responsibility) — SEED-476#split-the-agent-profile-script-by-responsibility
- [Keep dashboard done fixtures inside their window](seeds/SEED-473-keep-dashboard-done-fixtures-inside-their-window.md#keep-dashboard-done-fixtures-inside-their-window) — SEED-473#keep-dashboard-done-fixtures-inside-their-window
- [Keep registered inherited failures unread](seeds/SEED-474-keep-registered-inherited-failures-unread.md#keep-registered-inherited-failures-unread) — SEED-474#keep-registered-inherited-failures-unread
- [Keep successful practices out of process findings](seeds/SEED-010-learn-from-execution-retrospectives.md#keep-successful-practices-out-of-process-findings) — SEED-010#keep-successful-practices-out-of-process-findings
- [Learn from Spec Kit and Grill Me (research only)](seeds/SEED-453-learn-from-spec-kit-and-grill-me.md#learn-from-spec-kit-and-grill-me) — SEED-453#learn-from-spec-kit-and-grill-me
- [Start Cursor slices from complete Task briefs](seeds/SEED-345-session-token-efficiency.md#start-cursor-slices-from-complete-task-briefs) — SEED-345#start-cursor-slices-from-complete-task-briefs
- [Prefer E2E tests to drive development and optimize the retained suite before completion](seeds/SEED-365-e2e-development-and-test-optimization.md#drive-development-with-e2e-and-optimize-the-suite) — SEED-365#drive-development-with-e2e-and-optimize-the-suite
- [Limit first-layer test cases to ten lines](seeds/SEED-301-limit-first-layer-test-cases-to-ten-lines.md#limit-first-layer-test-cases-to-ten-lines) — SEED-301#limit-first-layer-test-cases-to-ten-lines
- [Run Open Dough tasks in the cloud](seeds/SEED-339-dashboard-cloud-agent-launches.md#run-open-dough-tasks-in-the-cloud) — SEED-339#run-open-dough-tasks-in-the-cloud
- [View token usage for dashboard-launched Cursor tasks](seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage) — SEED-360#view-cursor-task-token-usage
- [Reorder backlog stories in the dashboard](seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard) — SEED-386#reorder-backlog-stories-in-the-dashboard
- [Evaluate immediate submit and close](seeds/SEED-398-deferred-submit-and-close-follow-ups.md#evaluate-immediate-submit-and-close) — SEED-398#evaluate-immediate-submit-and-close
- [Publish the exact candidate from a moved workspace](seeds/SEED-464-optimize-distribution-test-feedback.md#publish-the-exact-candidate-from-a-moved-workspace) — SEED-464#publish-the-exact-candidate-from-a-moved-workspace
