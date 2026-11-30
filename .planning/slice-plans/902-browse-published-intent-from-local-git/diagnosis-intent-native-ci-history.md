# Native CI history parser loading

Run 46334628720 attempt 1, registered slice 7 revision `a6a26dcddbb4be8c0c61ad26a527dad52d9aef22`. Distribution Tests (2/3), job 141572018936, was the only failure in the complete inventory. It named `dashboard-ci-history-glance-read.test.mjs` and `dashboard-ci-scope-history-read.test.mjs`. Both failed before any assertions when Node rejected TypeScript parameter properties in `localPinnedRecords.ts`. See `ci-46334628720-1.json` and `ci-46334628720-distribution-job.log` in checkout Git evidence. The execution-complete record at `52794ebbe49f0a633884f9c94f73e21ff5f0b244` inherits that failure and observation remains open.

## Round 1

Hypothesis: the typed missing-Board-backlog handling in slice 7 added a runtime import from `reachablePaths.ts` to the local Git implementation. Native Node reaches `reachablePaths.ts` from the CI history parser and cannot load the newly reached storage class. Reproduce once using the two exact Distribution checks on the current published head. Preserve their assertions. Then keep the parser's shared path helpers independent of storage by handling the typed absence at their local file-at caller. Verify both exact checks and the affected backend pin and path consumers once. Stop for new diagnosis if the red or correction differs materially.

The slice 5 repair attempt 46332655605 was superseded by the next registered push. It had no failed job, with the affected backend shard 3/3 already successful. The succeeding slice 6 run 46333107267 passed. Retained cancellation inventory: `ci-46332655605-cancellation.json`.

The initial macOS invocation selected system Bash 3.2 and stopped before tests. With the installed Bash 5 first on `PATH`, both exact checks reproduced the same native TypeScript parser error under Node 24.21.0. The selected run failed before assertions, at the same storage constructor as CI. The terminal record is `ci-46334628720-native-red.log.run.json`.

## Correction

Keep the shared reachability module's dependency graph usable by the native parser. The file-at caller will handle typed absence when it reads the initial local Board backlog, then pass known text into the pure reachability check. The red and green use the same Distribution test command. Backend proof checks that the storage split preserves both generic Intent-selected files and the existing Board and path history behavior.

Both native checks passed on the unchanged Distribution test entry. The focused backend run passed 38 tests, covering selected text, sparse older pins, local failures, path history and reachable Board records. The sparse read again made one cold fetch and no warm calls to either external boundary. The execution review's product advice remains applicable. Checkout evidence: `ci-46334628720-native-green.log.run.json`, `ci-46334628720-path-consumers.log.run.json` and `ci-46334628720-native-consumer-trace.md`. The next hosted run should allow the history parser to initialize and run both original assertions.
