import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { localBoundaries } from "../../server/localBoundaries.ts";
import { startInProcessBoundaryHttp } from "../../test-support/support/inProcessBoundaryHttp.ts";

async function serveWithClock(initialTime: number) {
  const send = process.send?.bind(process);
  assert(send, "The dashboard fixture requires IPC.");
  let now = initialTime;
  let clockStopped = false;
  const clock = new EventEmitter();
  const boundary = localBoundaries({
    now: () => new Date(now),
    async wait(milliseconds, signal) {
      try {
        const next = once(clock, "tick", { signal });
        send({ checked: milliseconds });
        await next;
      } finally {
        if (signal.aborted) clockStopped = true;
      }
    },
  }).find(({ name }) => name === "dough-dashboard-backup");
  assert(
    boundary,
    "Dashboard backup did not mount in the local boundary list.",
  );
  const server = await startInProcessBoundaryHttp(boundary);
  process.on("message", (message: unknown) => {
    if (typeof message === "number") {
      now = message;
      clock.emit("tick");
    }
  });
  send({ origin: server.origin });
  await once(process, "disconnect");
  await server.closeBoundary();
  await server.closeHttp();
  assert(
    clockStopped,
    "Closing the dashboard did not stop its scheduling clock.",
  );
}

await serveWithClock(Number(process.argv[2]));
