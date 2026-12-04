// The local boundary (`./localBoundaries.ts`) through which a dashboard
// server keeps this user's incident record (`./incidentRecord.ts`) for its
// own process: it records `process-started` when mounted, watches the event
// loop for stalls (`./eventLoopWatch.ts`) while it runs, and on a clean
// close writes every entry it queued and then `process-ended`. A process
// whose record has no end is read as lost (`./incidentProcesses.ts`).
//
// A clean close is the server's SIGTERM, which Vite's dev and preview
// servers and the boundary server (`./boundaryServer.ts`) answer by closing
// every boundary and exiting. The production preview runs under `npm`
// (`./productionPreview.mjs`), which forwards the SIGTERM its process group
// already received, so the server receives two; with no listener left after
// the first, the second would kill it mid-close. This boundary listens for
// SIGTERM while mounted, so a repeated one waits for that close, and exits
// the process if it has not ended `terminationGraceMs` after the first.

import { startEventLoopWatch } from "./eventLoopWatch.ts";
import { appendIncident, flushIncidents } from "./incidentRecord.ts";

const terminationGraceMs = 10_000;

export function startIncidentLifecycle(): () => Promise<void> {
  appendIncident({ kind: "process-started" });
  const stopWatch = startEventLoopWatch();
  const releaseTermination = awaitCloseOnTermination();
  let ending: Promise<void> | undefined;
  return () => {
    ending ??= (async () => {
      stopWatch();
      appendIncident({ kind: "process-ended" });
      await flushIncidents();
      releaseTermination();
    })();
    return ending;
  };
}

function awaitCloseOnTermination(): () => void {
  let grace: NodeJS.Timeout | undefined;
  const terminated = () => {
    grace ??= setTimeout(() => process.exit(143), terminationGraceMs);
    grace.unref();
  };
  process.on("SIGTERM", terminated);
  return () => {
    process.off("SIGTERM", terminated);
  };
}
