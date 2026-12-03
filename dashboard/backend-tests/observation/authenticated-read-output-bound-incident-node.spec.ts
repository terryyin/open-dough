// A CLI answer over the output bound leaves safe, local incident evidence
// under the source and pin that admitted the read.
import { expect, onTestFinished, test } from "vitest";
import { readingAdditionAt } from "../../src/authenticatedReadRules.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import {
  incidentEntries,
  incidentFiles,
  inspect,
  knownSourceId,
  secretMarker,
} from "../../test-support/support/readDiagnostics.ts";
import {
  allocationRequestsSince,
  sharedAllocationsPublished,
} from "../../test-support/support/sharedAllocationReads.ts";
import {
  readAt,
  servedHolding,
} from "../../test-support/support/sharedReads.ts";

test("an oversized answer to an admitted read leaves a safe local failure in the incident record", async () => {
  const { shared, published, revision, cleanup } =
    await sharedAllocationsPublished();
  onTestFinished(cleanup);
  const boundary = await startInProcessAuthenticatedRead({
    ghTransport: "cli",
  });
  onTestFinished(boundary.close);
  const server = {
    baseURL: boundary.origin,
    origin: boundary.origin,
    github: boundary.github,
  };
  // The body alone exceeds the 32 MiB limit on the CLI's output.
  const oversizedAnswer = {
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ sha: secretMarker + "x".repeat(33 * 1024 * 1024) }),
  };
  const held = await servedHolding(
    server,
    shared.matches,
    oversizedAnswer,
    published,
  );
  held.release();

  const answer = await readAt(server, shared.query);
  expect(answer.status).toBe(502);
  expect(JSON.parse(answer.body)).toEqual({
    error: `The local GitHub CLI output exceeded the request's size limit while reading ${readingAdditionAt(shared.path, revision)}.`,
  });
  expect(answer.body).not.toContain(secretMarker);
  expect(allocationRequestsSince(server, held.before)).toEqual([shared.asked]);
  const seen = await inspect(server);
  const expected = {
    kind: "failed-read",
    source: knownSourceId,
    category: "addition",
    pin: revision,
    cause: "output-bound",
    failureCategory: "local",
  };
  expect(seen.status).toBe(200);
  expect(seen.record.failures).toMatchObject([expected]);
  const [failure] = seen.record.failures;
  expect(failure?.status).toBeUndefined();
  expect(failure?.rateLimit).toBeUndefined();
  expect(seen.body).not.toContain(secretMarker);

  await expect
    .poll(() =>
      incidentEntries(boundary.tempRoot).filter(
        ({ kind }) => kind === "failed-read",
      ),
    )
    .toMatchObject([expected]);
  for (const { text } of incidentFiles(boundary.tempRoot).files) {
    expect(text).not.toContain(secretMarker);
  }
}, 30_000);
