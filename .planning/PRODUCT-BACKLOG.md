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

- [Decide whether claim closure needs its own borrowed-checkout refresh rule](seeds/SEED-423-shrink-the-installed-distribution.md#decide-borrowed-checkout-refresh-rule) — SEED-423#decide-borrowed-checkout-refresh-rule ([plan](slice-plans/966-decide-borrowed-checkout-refresh-rule/PLAN.md))
- [Change launch records beside a running server under its lock](seeds/SEED-413-renovate-dashboard-unit-tests.md#lock-launch-store-writes-beside-server) — SEED-413#lock-launch-store-writes-beside-server ([plan](slice-plans/967-lock-launch-store-writes-beside-server/PLAN.md))
- [Speed up Git-heavy Distribution checks](seeds/SEED-464-optimize-distribution-test-feedback.md#speed-up-git-heavy-distribution-checks) — SEED-464#speed-up-git-heavy-distribution-checks ([plan](slice-plans/971-speed-up-git-heavy-distribution-checks/PLAN.md))
- [Prove working-tree preparation origins hold no released installation](seeds/SEED-334-product-wide-end-to-end-tests.md#prove-working-tree-origins-hold-no-release) — SEED-334#prove-working-tree-origins-hold-no-release ([plan](slice-plans/894-prove-working-tree-origins-hold-no-release/PLAN.md))
- [Retire the legacy skip readers](seeds/SEED-423-shrink-the-installed-distribution.md#retire-legacy-skip-readers) — SEED-423#retire-legacy-skip-readers ([plan](slice-plans/970-retire-legacy-skip-readers/PLAN.md))

## Backlog list

- [Run Distribution tests without Playwright or Chromium](seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-without-playwright-or-chromium) — SEED-464#run-distribution-tests-without-playwright-or-chromium
- [Run Distribution tests in one fast CI job](seeds/SEED-464-optimize-distribution-test-feedback.md#run-distribution-tests-in-one-fast-ci-job) — SEED-464#run-distribution-tests-in-one-fast-ci-job
- [Show Intent proof for Cucumber scenarios](seeds/SEED-463-show-intent-proof-for-cucumber-scenarios.md#show-intent-proof-for-cucumber-scenarios) — SEED-463#show-intent-proof-for-cucumber-scenarios
- [Learn from Spec Kit and Grill Me (research only)](seeds/SEED-453-learn-from-spec-kit-and-grill-me.md#learn-from-spec-kit-and-grill-me) — SEED-453#learn-from-spec-kit-and-grill-me
- [Start Cursor slices from complete Task briefs](seeds/SEED-345-session-token-efficiency.md#start-cursor-slices-from-complete-task-briefs) — SEED-345#start-cursor-slices-from-complete-task-briefs
- [Prefer E2E tests to drive development and optimize the retained suite before completion](seeds/SEED-365-e2e-development-and-test-optimization.md#drive-development-with-e2e-and-optimize-the-suite) — SEED-365#drive-development-with-e2e-and-optimize-the-suite
- [Limit first-layer test cases to ten lines](seeds/SEED-301-limit-first-layer-test-cases-to-ten-lines.md#limit-first-layer-test-cases-to-ten-lines) — SEED-301#limit-first-layer-test-cases-to-ten-lines
- [Run Open Dough tasks in the cloud](seeds/SEED-339-dashboard-cloud-agent-launches.md#run-open-dough-tasks-in-the-cloud) — SEED-339#run-open-dough-tasks-in-the-cloud
- [View token usage for dashboard-launched Cursor tasks](seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage) — SEED-360#view-cursor-task-token-usage
- [Reorder backlog stories in the dashboard](seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#reorder-backlog-stories-in-the-dashboard) — SEED-386#reorder-backlog-stories-in-the-dashboard
- [Answer CI follow-up cards within the read limit](seeds/SEED-457-dashboard-traffic-follow-ups.md#answer-ci-follow-up-cards-within-the-read-limit) — SEED-457#answer-ci-follow-up-cards-within-the-read-limit
- [Close a running Git check without an uncaught EPERM](seeds/SEED-458-abort-owned-processes-safely.md#close-a-running-git-check-without-an-uncaught-eperm) — SEED-458#close-a-running-git-check-without-an-uncaught-eperm
- [Prove follow-up order when a change overlaps the opening read](seeds/SEED-457-dashboard-traffic-follow-ups.md#prove-follow-up-order-when-a-change-overlaps-the-opening-read) — SEED-457#prove-follow-up-order-when-a-change-overlaps-the-opening-read
- [Evaluate immediate submit and close](seeds/SEED-398-deferred-submit-and-close-follow-ups.md#evaluate-immediate-submit-and-close) — SEED-398#evaluate-immediate-submit-and-close
