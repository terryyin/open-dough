# Distribution Node failure on the receipt writer increment

[Run 50611491225](https://github.com/terryyin/open-dough/actions/runs/50611491225),
attempt 1, failed in [Distribution Node Tests / tests](https://github.com/terryyin/open-dough/actions/runs/50611491225/job/156168638816)
at `372931a3724c1a9e79aeb2005876a1eb769fc49b`. Initial diagnostic identified the
Run Distribution Tests step. The attempt was in progress and the job log
was unavailable. No cause is attributed yet.

Slice 5 is paused at 5.1 active minutes. Its ten paths are preserved in
the managed stash `b30376597883562797cf44d1b9fb4aff5193b74b`.
The [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies. The working tree for the repair is the accepted writer candidate.

Round 1 will collect the exact job signature after GitHub exposes its logs.
The initial hypothesis is that the complete Distribution runner exposed a
case or timing condition absent from the six serial writer tests. Consult
the log before selecting one discriminating reproduction. The focused
writer suite had passed on an awake AC-powered Mac with one worker.

The completed attempt has one failed job. The retained job log at the Git
evidence path is `receipt-distribution-node-ci-50611491225.log`. Lines 389–392
report that `hosted-outcome-publication.test.mjs` passed but printed both
contention diagnostics. This runner requires passing jobs to be silent.
The evidence removes the initial timing hypothesis.

The discriminating reproduction runs only that file through the same
Distribution runner on this Mac. One attempt should exit 1 with the
same printed-output signature while the Node assertions pass.

The first command stopped at the Bash floor before selecting any test.
The Mac resolves its system Bash 3.2 by default. One reproduction with
the existing Homebrew Bash 5 on PATH will reach the actual failure
boundary.

The Bash 5 run reproduced the exact signature on its first attempt.
`receipt-writer-silent-runner-before-bash5.log.run.json` identifies the
candidate, command, and exit 1. The log contains both exact observed Git
contention tips. The six-case writer report remains in
`receipt-writer-exact-tips.log`. There were no temporary product edits.
Diagnosis ended after one round at approximately 1.5 active minutes.

The repair removes the two always-on diagnostics emitted from the same
test statement. It preserves the assertions for the first two candidates,
their common old tip, and the append onto the winning parent. The
single focused verification checks that the same runner now exits 0 with
no output while keeping its six case verdicts. The repair does not
change the runner or production code.

After formatting, authored lint and the same Distribution runner passed.
The runner emitted nothing. Its case report recorded six passes. The
command, exit status and case report are retained as
`receipt-writer-silent-runner-after.log.run.json` and
`receipt-writer-silent-runner-after.cases` in the Git evidence path.
The full failed CI attempt had no other failed jobs.

The next branch CI run will test whether removing the passing diagnostics
clears the Distribution Node job. Use one automatically triggered run of
the repair candidate. Investigate any reported failure before repeating.
