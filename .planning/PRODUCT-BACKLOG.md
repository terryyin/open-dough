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

- [Find cloud sessions and see which finished](seeds/SEED-339-dashboard-cloud-agent-launches.md#find-cloud-sessions-and-see-which-finished) — SEED-339#find-cloud-sessions-and-see-which-finished ([plan](slice-plans/1019-find-cloud-sessions-and-see-which-finished/PLAN.md))
- [Show when Codex Cloud needs input on the launching dashboard](seeds/SEED-339-dashboard-cloud-agent-launches.md#show-when-codex-cloud-needs-input) — SEED-339#show-when-codex-cloud-needs-input ([plan](slice-plans/1012-show-when-codex-cloud-needs-input/PLAN.md))
- [Run Open Dough tasks on Cursor Cloud Agents](seeds/SEED-339-dashboard-cloud-agent-launches.md#run-tasks-on-cursor-cloud-agents) — SEED-339#run-tasks-on-cursor-cloud-agents ([plan](slice-plans/1014-run-tasks-on-cursor-cloud-agents/PLAN.md))

## Backlog list

- [Delete the merged branch a Claude Code cloud execution leaves behind](seeds/SEED-339-dashboard-cloud-agent-launches.md#delete-a-merged-claude-cloud-branch) — SEED-339#delete-a-merged-claude-cloud-branch
- [Read failed CI logs through a current GitHub CLI](seeds/SEED-010-learn-from-execution-retrospectives.md#read-ci-logs-through-a-current-github-cli) — SEED-010#read-ci-logs-through-a-current-github-cli
- [Admit a story whose Goal is written in a form its seeds already use](seeds/SEED-010-learn-from-execution-retrospectives.md#admit-the-goal-forms-seeds-use) — SEED-010#admit-the-goal-forms-seeds-use
- [Leave no draft behind in the checkout that admitted it](seeds/SEED-010-learn-from-execution-retrospectives.md#leave-no-admitted-draft-behind) — SEED-010#leave-no-admitted-draft-behind
- [Prove Review scope while a story's sessions are still read](seeds/SEED-494-open-the-board-without-downloading-every-done-session.md#prove-review-scope-while-sessions-are-read) — SEED-494#prove-review-scope-while-sessions-are-read
- [Read published sessions in one Git batch](seeds/SEED-496-batch-published-session-reads.md#batch-published-session-reads) — SEED-496#batch-published-session-reads
- [Fit the Board above the phone browser's toolbar](seeds/SEED-488-fit-the-board-above-the-phone-browser-toolbar.md#fit-the-board-above-the-phone-browser-toolbar) — SEED-488#fit-the-board-above-the-phone-browser-toolbar
- [Offer to refresh an outdated Dashboard tab](seeds/SEED-497-offer-to-refresh-an-outdated-dashboard.md#offer-to-refresh-an-outdated-dashboard) — SEED-497#offer-to-refresh-an-outdated-dashboard
- [Resolve a backlog reorder conflict in a session](seeds/SEED-386-reorder-backlog-stories-in-the-dashboard.md#resolve-a-backlog-reorder-conflict-in-a-session) — SEED-386#resolve-a-backlog-reorder-conflict-in-a-session
- [Learn from Spec Kit and Grill Me (research only)](seeds/SEED-453-learn-from-spec-kit-and-grill-me.md#learn-from-spec-kit-and-grill-me) — SEED-453#learn-from-spec-kit-and-grill-me
- [Prefer E2E tests to drive development and optimize the retained suite before completion](seeds/SEED-365-e2e-development-and-test-optimization.md#drive-development-with-e2e-and-optimize-the-suite) — SEED-365#drive-development-with-e2e-and-optimize-the-suite
- [Limit first-layer test cases to ten lines](seeds/SEED-301-limit-first-layer-test-cases-to-ten-lines.md#limit-first-layer-test-cases-to-ten-lines) — SEED-301#limit-first-layer-test-cases-to-ten-lines
- [Connect to a Codex Cloud session from another dashboard](seeds/SEED-339-dashboard-cloud-agent-launches.md#connect-to-codex-cloud-from-another-dashboard) — SEED-339#connect-to-codex-cloud-from-another-dashboard
- [View token usage for dashboard-launched Cursor tasks](seeds/SEED-360-cursor-task-token-usage.md#view-cursor-task-token-usage) — SEED-360#view-cursor-task-token-usage
- [Evaluate immediate submit and close](seeds/SEED-398-deferred-submit-and-close-follow-ups.md#evaluate-immediate-submit-and-close) — SEED-398#evaluate-immediate-submit-and-close
- [Publish the exact candidate from a moved workspace](seeds/SEED-464-optimize-distribution-test-feedback.md#publish-the-exact-candidate-from-a-moved-workspace) — SEED-464#publish-the-exact-candidate-from-a-moved-workspace
- [Choose settings, see input requests and start ad hoc work in Claude Code cloud](seeds/SEED-339-dashboard-cloud-agent-launches.md#extend-claude-code-cloud-launches) — SEED-339#extend-claude-code-cloud-launches
- [Carry the Grok Build cloud behaviors the first launch left deferred](seeds/SEED-339-dashboard-cloud-agent-launches.md#carry-the-deferred-grok-build-cloud-behaviors) — SEED-339#carry-the-deferred-grok-build-cloud-behaviors
