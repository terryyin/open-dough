# Slice 6 diagnosis: :33 of agent-launch-follow-up-file-admission.spec.ts

Status: cause measured. Not implemented or proved, because the 15-minute slice clock ran out. Instrumentation is reverted and git diff is empty.

## Phase timing (temporary performance.now logs in doneStoryStart.ts and doneStoryPublishedHistory.ts)
| run | load | :33 total | fixture (configuredFixtureProject) | publishedFileAt (sync + requirePublishedCompletion) | 4x synced() in launch | 3 refusals (inferred) | final accept | :11 total |
|---|---|---|---|---|---|---|---|---|
| s6-diag-1 | 3.2-4.1 | 987 | 333 | 149 | 24+23+24+24=95 | ~305 | 105 | 549 |
| s6-diag-2 | 7-10 (synthetic, rising) | 3796 | 1041 | 597 | 110+82+75+63=330 | ~1260 | 564 | 1704 |
| s6-diag-3 | 11-15 (synthetic, rising) | 3941 | 1129 | 578 | 106+132+96+107=441 | ~1280 | 511 | 1919 |
Synthetic load: 22 `yes > /dev/null` processes on 16 cores, PIDs in /tmp/s6-yes.pids. All were killed and `pgrep -x yes` found none.

## Reading
- The 5 reads of the same published completion (publishedFileAt plus 4 Start admissions) take about 58% of :33 (about 2.3 s at load 15).
- The product does not repeat work within a request. Start's file admission (followUpAdmission.ts:79 -> followUpFileAdmission.ts -> admitHistoricalReviewedFile -> requirePublishedCompletion) reads the review once per request. The cost repeats only because the case sends 4 independent requests, and each one is a required observation.
- The fixture costs about 29% (1.1 s), and :11 pays the same.
- The test-side synced() before each launch costs about 11% (0.44 s). It is redundant for this case, because publishedFileAt has already synced and nothing advances origin between the requests.
- Receiving host and drain take under 5 ms.

## Candidate remedies (not authorized or decided here)
1. Product: memoize the published completion's review per synced origin revision across admissions. This is a real change with consumers (storyReviewResultRead, storyReviewAdmission, follow-up admission) and needs a consumer trace and their specs.
2. Test: drop the per-launch synced() in doneStoryStart's startAt/launch for cases that synced already. This saves only about 11%, which is thin at load 20. It touches 6 sibling specs.
3. Test: compose the published completion once, outside the case. aDoneStoryStart registers onTestFinished, so it cannot run in beforeAll as written, and this only moves the cost out of the test timeout without removing it.

## Final evaluation, same window (coordinator, 29 Nov 2026 11:06–11:10)

Twelve files (eleven specs; `execution-checkout-start` split in slice 4),
44 cases, default timeout, under 22 synthetic `yes` processes on 16 cores
(all stopped afterwards), interleaved:

| Run | Load (1 min) | Result | Wall |
| --- | --- | --- | --- |
| base `65b14c321` #1 | 29 → 37 | 44/44, 21 cases ≥ 3 s, max 6.9 s | 81.2 s |
| candidate `ea5126c` #1 | 37 → 35 | 44/44, 3 cases ≥ 3 s, max 4.7 s | 29.6 s |
| base #2 | 35 → 33 | 44/44, 2 cases ≥ 3 s, max 4.7 s | 54.9 s |
| candidate #2 | 33 → 33 | 44/44, 2 cases ≥ 3 s, max 4.5 s | 31.6 s |

Candidate cases at or over 2.5 s: `agent-launch-preparation-continuation-refusal:188`
(4.5–4.7 s, real start kept by scope), follow-up `:33` (3.6–3.7 s),
`isolated-start-before-establishment:161` (2.6–3.1 s, real start kept).
Under natural load ≈21 (other sessions' work), follow-up `:33` failed 3 of 3
on the 5 s timeout at both base and candidate (`c-followup-*`, `c-cmp-*`).
