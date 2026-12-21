# Terminal avatar setup CI failure

[CI run 50918097752, attempt 1](https://github.com/terryyin/open-dough/actions/runs/50918097752)
on `ab841efa7ea87630ef401962946c1f8b64c7b827` passed the frontend and
backend jobs after the import correction. Only E2E shard 4 failed.
The quiet CI repair boundary at that revision had no uncommitted work and
made no stash entry.

The Terminal avatar scenario times out during launch setup, before the
portrait assertions. At the failed trace call `wdwf@10350`, the 1280×720 page
has a 640px Terminal panel open. The Board row has `data-hidden="2 3"`, so
the second column is paged out. Its DOM still contains the one Taken story and
a session entry with its native Claude ID. The failure snapshot also shows
the `Taken 1 entry` paging button. The visible Taken role locator returns
zero at that point even though the launch settled.

The failing setup, Board paging, and page-object code are unchanged from
merged trunk `08c68ede8`. This is a test prerequisite that depends on which
column fits beside the Terminal. It does not establish a failure in launch
or avatar behavior. Diagnosis round 1 ended after 1.4 active minutes. One
matching failure was observed on the GitHub Chromium shard. Local diagnosis
used the captured failure and did not rerun the original race.

The repair reads the session ID from the same kept record the test already
uses, after the existing reconciliation wait. The count of visible Board
rows was only a setup gate. The scenario still checks the exact native
session in Terminal after launch and every reopen, plus the original avatar
and header assertions. One focused local run will test the hypothesis that
this removes the timing dependency without weakening those checks. Stop on
its terminal result and inspect any new failure before another run.

The first focused run passed authored lint, typechecks, and the one
Chromium avatar case in 9.6 seconds. The run used one worker on the connected
Mac on AC power. No runtime or fixture code changed. The recorded
`terminal-avatar-ci-fix.log.run.json` returned exit 0. One managed CI run on
the published repair will check whether the old visible-row timeout is gone
under the original runner conditions. Inspect the first failing assertion if
the job fails again.

The [shared failure policy](../../../Distribution/src/skills/dough-execute-plan/references/failure-policy.md)
applies. The failed shard report and trace are in the checkout's Git evidence.
