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

## Sessions after slice 3

The matched bracket reran the published Take `b94adba5d` in a disposable
detached checkout, then the accepted slice 3 code in the story checkout.
Both used the locked install, the identical fixture and a single Chromium
worker on AC power. The machine's one-minute load was 4.80 before baseline
and 4.95 before the scoped run. The scratch checkout was retired after proof.
The raw samples and terminal records stayed in the worktree's Git evidence
directory as `sessions-bracket-{before,after}.jsonl` and
`browser-sessions-bracket-{before,after}.{log,exit}`.

```sh
DOUGH_HISTORY_SAMPLE_OUTPUT=/tmp/dough-history-337-892dde6d/sessions-bracket-before.jsonl caffeinate -s -i npm run test:e2e -- e2e/intent/dashboard-history-measurement.spec.ts --grep 'continued session visibility' --workers=1 --repeat-each=3
DOUGH_HISTORY_SAMPLE_PHASE=scoped DOUGH_HISTORY_SAMPLE_OUTPUT=/tmp/dough-history-337-892dde6d/sessions-bracket-after.jsonl caffeinate -s -i npm run test:e2e -- e2e/intent/dashboard-history-measurement.spec.ts --grep 'continued session visibility' --workers=1 --repeat-each=3
```

| Session action | Baseline | Scoped |
| --- | --- | --- |
| Overview and history transfer | 2 GETs, 1,509,581–1,509,586 B transferred, 11,832,667 B decoded | 1 overview GET, 320,220–320,221 B transferred, 2,090,182 B decoded |
| First 20 rows from navigation | 677–1,233 ms | 668–746 ms |
| First 20 rows from opening | 456–991 ms | 456–490 ms |
| Reveal 20 more | 0 GETs, 30–35 ms | 0 GETs, 28–32 ms |
| Open one final report | 1 exact GET, 853 B transferred, 639 B decoded, 185–272 ms | 1 exact GET, 853 B transferred, 639 B decoded, 195–278 ms |
| Reopen reached range | 0 GETs, 264–327 ms | 0 GETs, 169–432 ms |

The scoped opening transfers 79% fewer overview and history bytes. The
overview gained about 5.5 kB compressed for the compact landing identity
used by review. The first post-change sample under a one-minute load of
9.18 transferred the same bytes and took 1,041–1,416 ms from navigation.
The matched bracket supports the transfer result, with variable timing.
The separate retained-history E2E saw one scoped GET to inspect details,
zero on warm reopen, and one after a new history revision on next inspection.
