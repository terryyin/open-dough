# Hosted reconciliation CI diagnosis

Round 1 used 2.6 active minutes to diagnose
[CI run 50915998984, attempt 1](https://github.com/terryyin/open-dough/actions/runs/50915998984)
for `ac5d1cb9ae6e22accd0a3c60addc5152fb55387a`. Story branch
`f223c7ac638ac9cc18114436e927fa5d1b62be4d` adds accepted native Refinement
evidence only. The repair stash found a clean checkout and saved no entry.

The complete test logs and downloaded artifacts account for all four jobs.
The frontend job `157172437888` reported 12 Usage suites failing to import
with a `launchWorkflowNames` initialization error. The backend job
`157172438097` reported 78 suite-load failures with Zod receiving the
uninitialized value from `launchRequest.ts:75`. Its nine failing Usage
assertions also returned the initialization error, including the subprocess
that should have reached the injected removal failure. The report steps
rejected incomplete proof records after the failed tests and still
uploaded the failure artifacts. End-to-end shards `157172438264` and
`157172437832` reported five Usage failures. One prints the initialization
error directly. The trace network records for the other four show
`__usage/token-index` returning 503 with the same error in the response.

A cold import of `usageRefreshMain.ts` without inputs reached argument
validation. One cold import of the Usage summary process then matched the
exact failure on macOS with Node 24.21.0 and no competing candidate
Dashboard. The module path is `launchWorkflow → sessionCapabilities →
cloudStory → launchRequest → launchWorkflow`. The reconciliation added
the `sessionCapabilities → cloudStory` dependency for the session label.
An archived copy of merged trunk `08c68ede8` ran the Usage subprocess and
wrote its summary. No production checkout or probe state was changed
during diagnosis.

The fix moves the existing Cloud-aware label function to `cloudStory`,
its presentation owner. The story card and Sessions sidebar still use
the same label function. One cold Usage subprocess on the repaired tree
wrote the expected summary document against an absent store. Authored
lint and type checking passed, followed by 24 backend tests and 48
frontend tests. The coordinator ran nine browser cases successfully,
covering all five failing Usage cases and four Cloud launch cases.

Proof records in the checkout's Git evidence directory are
`cloud-reconcile-ci-red-cycle.log.run.json`,
`cloud-reconcile-ci-trunk-worker.log.run.json`,
`cloud-reconcile-ci-green-worker.log.run.json`,
`cloud-reconcile-ci-fix.log.run.json` and
`cloud-reconcile-ci-e2e-fix.log.run.json`. The acceptance hypothesis for
one CI run on the repaired candidate is that removing the dependency
restores initializers in every launch and Usage entry order. Inspect all
required jobs before accepting it. If the signature repeats, stop and
reassess the runtime graph before another run.

The [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
governs publication and repeating proof.
