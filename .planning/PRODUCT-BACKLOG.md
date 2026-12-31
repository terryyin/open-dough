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

- [Settle oversized files while planning](seeds/SEED-010-learn-from-execution-retrospectives.md#settle-oversized-files-while-planning) — SEED-010#settle-oversized-files-while-planning ([plan](slice-plans/1013-settle-oversized-files-while-planning/PLAN.md))
- [Count active time after a stopped command](seeds/SEED-010-learn-from-execution-retrospectives.md#count-active-time-after-a-stopped-command) — SEED-010#count-active-time-after-a-stopped-command ([plan](slice-plans/1027-count-active-time-after-a-stopped-command/PLAN.md))

## Backlog list

- [Retry transcription without recording again](seeds/SEED-503-recover-voice-input.md#retry-voice-transcription) — SEED-503#retry-voice-transcription
- [Use iOS speech recognition for a failed transcription](seeds/SEED-503-recover-voice-input.md#use-ios-for-a-failed-transcription) — SEED-503#use-ios-for-a-failed-transcription
- [Skip the refactor pass after a compared move](seeds/SEED-010-learn-from-execution-retrospectives.md#skip-the-refactor-pass-after-a-compared-move) — SEED-010#skip-the-refactor-pass-after-a-compared-move
- [Land a launch the first time](seeds/SEED-010-learn-from-execution-retrospectives.md#land-a-launch-first-time) — SEED-010#land-a-launch-first-time
- [Measure a stated bound first](seeds/SEED-010-learn-from-execution-retrospectives.md#measure-a-stated-bound-first) — SEED-010#measure-a-stated-bound-first
- [Learn from Spec Kit and Grill Me (research only)](seeds/SEED-453-learn-from-spec-kit-and-grill-me.md#learn-from-spec-kit-and-grill-me) — SEED-453#learn-from-spec-kit-and-grill-me
- [Prefer E2E tests to drive development and optimize the retained suite before completion](seeds/SEED-365-e2e-development-and-test-optimization.md#drive-development-with-e2e-and-optimize-the-suite) — SEED-365#drive-development-with-e2e-and-optimize-the-suite
- [Limit first-layer test cases to ten lines](seeds/SEED-301-limit-first-layer-test-cases-to-ten-lines.md#limit-first-layer-test-cases-to-ten-lines) — SEED-301#limit-first-layer-test-cases-to-ten-lines
- [Connect to a Codex Cloud session from another dashboard](seeds/SEED-339-dashboard-cloud-agent-launches.md#connect-to-codex-cloud-from-another-dashboard) — SEED-339#connect-to-codex-cloud-from-another-dashboard
- [Evaluate immediate submit and close](seeds/SEED-398-deferred-submit-and-close-follow-ups.md#evaluate-immediate-submit-and-close) — SEED-398#evaluate-immediate-submit-and-close
- [Publish the exact candidate from a moved workspace](seeds/SEED-464-optimize-distribution-test-feedback.md#publish-the-exact-candidate-from-a-moved-workspace) — SEED-464#publish-the-exact-candidate-from-a-moved-workspace
- [Choose settings, see input requests and start ad hoc work in Claude Code cloud](seeds/SEED-339-dashboard-cloud-agent-launches.md#extend-claude-code-cloud-launches) — SEED-339#extend-claude-code-cloud-launches
- [Carry the Grok Build cloud behaviors the first launch left deferred](seeds/SEED-339-dashboard-cloud-agent-launches.md#carry-the-deferred-grok-build-cloud-behaviors) — SEED-339#carry-the-deferred-grok-build-cloud-behaviors
- [Show when Codex Cloud needs input on the launching dashboard](seeds/SEED-339-dashboard-cloud-agent-launches.md#show-when-codex-cloud-needs-input) — SEED-339#show-when-codex-cloud-needs-input
- [Carry the GraphBuild usage limits left deferred](seeds/SEED-501-carry-graphbuild-usage-limits-left-deferred.md#carry-graphbuild-usage-limits-left-deferred) — SEED-501#carry-graphbuild-usage-limits-left-deferred
