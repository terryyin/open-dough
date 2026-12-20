# Publish an authorized hosted outcome

Use this when the launch explicitly supplied hosted outcome authority and
the project, story, workflow and launch reference. Keep that exact context
with the workflow. Before retiring its worktree, retain a surviving checkout
of the verified project and the path to the installed writer there.

The owning workflow judges the outcome after its required operations settle.
For Refinement, publish `succeeded` after the preparation and release of
Preparing are accepted on origin and the workflow has finished.
For Execution, publish `succeeded` after origin accepts the final closure on
the integration branch and the required wrap-up operations settle. In Story
Branch Mode this requires accepted integration. A Take, progress update or
closure that only reached the story branch leaves the outcome unset.
Use `failed` for an explicit terminal failure of the launched workflow.
A workflow that can continue, including one waiting on a decision, leaves
the outcome unset.

From the surviving checkout, use `node` to run the installed
`dough-execute-plan/scripts/hosted-outcome-publication.mjs` with `--workspace`
naming that checkout. Supply the launch's `--project`, `--story`,
`--workflow` and `--launch` values and the judged `--outcome`. The writer
publishes only to the authorized outcome ref and confirms the receipt on
origin. Report an unresolved publication separately and keep its exact
inputs for retry. Retry the receipt without repeating accepted workflow work.
