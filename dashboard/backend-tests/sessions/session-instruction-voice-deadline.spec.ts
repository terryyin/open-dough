// How long the instruction transcription boundary allows one request.
import { createServer } from "node:http";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { instructionRecordedMillisecondsHeader } from "../../src/instructionTranscription.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { seedVoiceKey } from "../../test-support/support/voicePage.ts";
import {
  startInstructionVoiceBoundary,
  startVoiceProvider,
} from "./instructionVoiceBoundary.ts";

// The waits of a minute or more the server sets while it answers one clip.
async function longWaitsWhileTranscribing(declared: string | undefined) {
  const provider = await startVoiceProvider();
  seedVoiceKey(path.join(provider.machine, "home"));
  const { url, headers } = await startInstructionVoiceBoundary();
  const timers = vi.spyOn(globalThis, "setTimeout");
  onTestFinished(() => {
    timers.mockRestore();
  });
  const response = await rawRequest({
    url,
    method: "POST",
    headers: {
      ...headers,
      ...(declared === undefined
        ? {}
        : { [instructionRecordedMillisecondsHeader]: declared }),
    },
    body: "nonempty audio",
  });
  expect(response.status).toBe(200);
  return timers.mock.calls
    .map(([, milliseconds]) => milliseconds)
    .filter(
      (milliseconds) => milliseconds !== undefined && milliseconds >= 60_000,
    );
}

test("a clip is allowed a minute plus its declared recorded length", async () => {
  expect(await longWaitsWhileTranscribing("180000")).toEqual([240_000]);
});

test.each([undefined, "", "three minutes", "-180000", "Infinity"])(
  "a clip declaring %j as its recorded length is allowed a minute",
  async (declared) => {
    expect(await longWaitsWhileTranscribing(declared)).toEqual([60_000]);
  },
);

test.each(["3600000", "3600001", "1e300"])(
  "a clip declaring %s ms is allowed no more than 61 minutes",
  async (declared) => {
    expect(await longWaitsWhileTranscribing(declared)).toEqual([3_660_000]);
  },
);

test.each([
  { limit: "Node's default", before: undefined, after: 3_660_000 },
  { limit: "a longer limit", before: 7_200_000, after: 7_200_000 },
  { limit: "no limit", before: 0, after: 0 },
])(
  "with $limit on arriving requests, the server lets the longest allowed upload arrive",
  async ({ before, after }) => {
    const server = createServer();
    if (before !== undefined) server.requestTimeout = before;
    await startInstructionVoiceBoundary(server);
    expect(server.requestTimeout).toBe(after);
  },
);
