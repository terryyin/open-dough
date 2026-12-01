import { get, type IncomingMessage } from "node:http";
import path from "node:path";
import { expect, onTestFinished, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { installAuthenticatedReadMiddleware } from "../../server/authenticatedRead.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { startInProcessAuthenticatedRead } from "../../test-support/support/inProcessAuthenticatedRead.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import { streamOrigin, streamUrl } from "./revisionStreamBoundary.ts";

test("the same-origin stream sends a named machine token and an ordinary Git confirmation on one response", async () => {
  const read = vi.fn(() => Promise.resolve(makeMe.aMachineAnswer.please()));
  const sessions = new MachineSessionObservation(
    read,
    () => Promise.resolve(["open-dough"]),
    { waitMs: 30_000, reuseMs: 1_000 },
  );
  const refresh = new ProjectRefresh();
  const server = await startInProcessAuthenticatedRead({
    install: (middlewares) =>
      installAuthenticatedReadMiddleware(
        middlewares,
        refresh,
        sessions.subscribeRevision,
      ),
  });
  const local = await streamOrigin(path.join(server.tempRoot, "home")).catch(
    async (error: unknown) => {
      await server.close();
      throw error;
    },
  );
  onTestFinished(async () => {
    try {
      await server.close();
    } finally {
      sessions.closeRevisionDelivery();
      await refresh.close();
      await local.close();
    }
  });
  const revision = local.repository.trunkSha;
  const url = streamUrl(
    { baseURL: server.origin, origin: server.origin },
    `&at=${revision}`,
  );
  const refused = await rawRequest({
    url,
    headers: { Origin: "http://foreign.example" },
  });
  expect(refused.status).toBe(403);
  expect(read).not.toHaveBeenCalled();

  const response = await new Promise<IncomingMessage>((resolve, reject) => {
    get(url, { headers: { Origin: server.origin } }, resolve).once(
      "error",
      reject,
    );
  });
  onTestFinished(() => {
    response.destroy();
  });
  expect(response.statusCode).toBe(200);
  expect(response.headers["content-type"]).toMatch(/^text\/event-stream/);
  expect(response.headers["cache-control"]).toBe("no-store");
  const shown = await sessions.observed(new AbortController().signal);
  const machine = `event: machine-sessions-revision\ndata: ${JSON.stringify({ revision: shown.revision })}`;
  let bytes = "";
  for await (const chunk of response.setEncoding("utf8")) {
    bytes += String(chunk);
    const complete = bytes.split("\n\n").slice(0, -1);
    if (
      complete.includes(machine) &&
      complete.some((frame) => frame.startsWith("data: "))
    )
      break;
  }
  const frames = bytes.split("\n\n");
  expect(frames).toContain(machine);
  const git = frames.find((frame) => frame.startsWith("data: "));
  expect(JSON.parse(git?.slice("data: ".length) ?? "null")).toMatchObject({
    revision,
    changed: false,
  });
  expect(git).toMatch(/"askedAt":"[^"]+"/);
  expect(git).toMatch(/"confirmedAt":"[^"]+"/);
  expect(read).toHaveBeenCalledTimes(1);
});
