# Paired browser measurements

## Baseline

The paired browser baseline ran on the story branch at `b94adba5d` before
product edits, with AC power, Node 24.21.0, and one Chromium worker. The
disposable session fixture used C's 1,005 records and 1,034 attempts with a
fixed browser clock and the replay catalog. The CI fixture used seven
measured builds, a landing reusing a measured attempt, a pending gap, a
final gap, and a prior-build reference. The exact browser probe and its
samples are in the checkout's `open-dough/evidence` Git directory as
`dashboard-history-measurement.spec.ts` and `baseline.jsonl`. Place the
probe at `e2e/intent/dashboard-history-measurement.spec.ts` while running it.
`browser-baseline-repeat.log.run.json` retains the terminal run record.

```sh
caffeinate -s -i npm run test:e2e -- e2e/intent/dashboard-history-measurement.spec.ts --workers=1 --repeat-each=3
```

| Baseline action | Requests and transferred bytes | Time across three repeats |
| --- | --- | --- |
| Navigate and expand Recently done | One overview, 314,736–314,740 B transferred (2,031,292 B decoded), and one bulk history, 1,194,844–1,194,851 B transferred (9,801,375 B decoded). Both gzip. | 548–598 ms from navigation, 374–427 ms from opening to the first 20 rows |
| Reveal 20 more, inspect one Claude final report, reopen | Zero reads on reveal or reopen. One exact report, 853 B transferred (639 B decoded), after the bulk answer arrived. | Reveal 28–31 ms, report 118–281 ms, warm reopen 170–432 ms |
| Navigate to Project Intent CI status | One full history read, 4,524 B transferred (4,225 B decoded). The concurrent machine overview used 1,321 B. | Chart 409–446 ms from navigation |
| Activate the latest CI mark, disclose evidence, reopen | Zero history requests after the initial response. The mark exposed its date and measured time. The disclosure showed all nine entries. | Mark readout 11–15 ms, evidence 86–320 ms, warm reopen 176–443 ms |

Playwright recorded completed response sizes, with transfer measured as body
plus headers and decoded bytes measured from the browser's response body.
The session comparison includes the overview and any bulk or scoped history
reads. Automatic-start-message GETs remain visible in the raw samples. The
browser fixture uses the replay catalog and records without C's 44 synthetic
worktrees. These timings cover the measured local interactions.
