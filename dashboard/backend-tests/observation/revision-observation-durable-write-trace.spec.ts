// The revision observation trace of a durable record write
// (../../server/revisionObservationTrace.ts): when on, it names each step
// with its time since the write started and the event-loop delay over the
// write; when off, it records nothing and the write still completes.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test } from "vitest";
import { replaceDurableJson } from "../../server/durableJsonReplacement.ts";
import {
  type RevisionObservationTrace,
  traceDurableWrite,
} from "../../server/revisionObservationTrace.ts";

async function tracedWrite(on: boolean) {
  const directory = await mkdtemp(path.join(tmpdir(), "durable-write-trace-"));
  const steps: string[] = [];
  const trace: RevisionObservationTrace = {
    on,
    record: (step) => steps.push(step),
  };
  const file = path.join(directory, "record.json");
  try {
    await traceDurableWrite(trace, "record", (step) =>
      replaceDurableJson(`${file}.tmp`, file, '{"written":true}', step),
    );
    return { steps, written: await readFile(file, "utf8") };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test("an enabled trace times each durable write step and the loop delay", async () => {
  const { steps, written } = await tracedWrite(true);
  expect(written).toBe('{"written":true}');
  const ms = String.raw`\+\d+\.\dms`;
  expect(steps).toEqual([
    "record start",
    expect.stringMatching(new RegExp(`^record data fsync ${ms}$`)),
    expect.stringMatching(new RegExp(`^record rename ${ms}$`)),
    expect.stringMatching(new RegExp(`^record directory fsync ${ms}$`)),
    expect.stringMatching(
      new RegExp(
        String.raw`^record end ${ms} loop-delay max=\d+\.\dms mean=\d+\.\dms$`,
      ),
    ),
  ]);
});

test("a trace that is off records nothing and the write completes", async () => {
  expect(await tracedWrite(false)).toEqual({
    steps: [],
    written: '{"written":true}',
  });
});
