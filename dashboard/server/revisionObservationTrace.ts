// An opt-in trace of revision streams on stderr: each stream
// opened (`./revisionStreamObservation.ts`), each event written and each
// stream ended (`./revisionStreamEvents.ts`), and each step of the durable
// Board confirmation record (`./boardConfirmation.ts`), with the time it
// happened. Only a process started with `DOUGH_REVISION_OBSERVATION_TRACE=1`
// writes it, as a test's dashboard server does, so a stalled observation
// names the step it stopped at.

import { monitorEventLoopDelay, performance } from "node:perf_hooks";

export type RevisionObservationTrace = {
  readonly on: boolean;
  readonly record: (step: string) => void;
};

export function processRevisionObservationTrace(): RevisionObservationTrace {
  return {
    on: process.env["DOUGH_REVISION_OBSERVATION_TRACE"] === "1",
    record: (step) =>
      process.stderr.write(
        `revision-observation ${new Date().toISOString()} ${step}\n`,
      ),
  };
}

export function traceRevisionObservation(step: string): void {
  const trace = processRevisionObservationTrace();
  if (trace.on) trace.record(step);
}

// Traces a durable write's steps, each with the milliseconds since it
// started, and the process's event-loop delay over the write: a slow step
// beside a low delay names the disk, a high delay a starved process.
export async function traceDurableWrite(
  trace: RevisionObservationTrace,
  name: string,
  write: (step: (step: string) => void) => Promise<void>,
): Promise<void> {
  if (!trace.on) return write(() => undefined);
  const started = performance.now();
  const elapsed = () => `+${(performance.now() - started).toFixed(1)}ms`;
  const loopDelay = monitorEventLoopDelay({ resolution: 10 });
  loopDelay.enable();
  trace.record(`${name} start`);
  try {
    await write((step) => {
      trace.record(`${name} ${step} ${elapsed()}`);
    });
  } finally {
    loopDelay.disable();
    trace.record(
      `${name} end ${elapsed()} loop-delay max=${(loopDelay.max / 1e6).toFixed(1)}ms mean=${((loopDelay.mean || 0) / 1e6).toFixed(1)}ms`,
    );
  }
}
