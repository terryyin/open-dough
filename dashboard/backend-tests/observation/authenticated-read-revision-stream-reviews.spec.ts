// A revision stream that asks for story review states (`reviews=1`) on the
// dashboard server's local boundaries (../../server/localBoundaries.ts):
// its first frame is the named review-states event with every configured
// project's states, and each review saved through another request follows
// on every such stream in order. A refused save sends nothing, and a stream
// without the ask carries revision answers alone.
import http from "node:http";
import { expect, test } from "vitest";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import {
  storyReviewStateEndpoint,
  storyReviewStatesEvent,
} from "../../src/storyReviewState.ts";
import {
  streamServer,
  streamUrl,
  withStreamOrigin,
} from "./revisionStreamBoundary.ts";

const identity = "SEED-331#explain-the-ci-pause";

type Frame = { readonly event: string; readonly data: unknown };

// The frames a stream has written so far, read as text the way EventSource
// reads them.
function framesOf(url: string, origin: string) {
  const frames: Frame[] = [];
  let buffer = "";
  const req = http.get(
    url,
    { agent: false, headers: { Origin: origin } },
    (res) => {
      res.setEncoding("utf8");
      res.on("data", (chunk: string) => {
        buffer += chunk;
        let split: number;
        while ((split = buffer.indexOf("\n\n")) !== -1) {
          const lines = buffer.slice(0, split).split("\n");
          buffer = buffer.slice(split + 2);
          const field = (name: string) =>
            lines
              .find((line) => line.startsWith(`${name}: `))
              ?.slice(name.length + 2);
          frames.push({
            event: field("event") ?? "message",
            data: JSON.parse(field("data") ?? "null"),
          });
        }
      });
    },
  );
  req.on("error", () => undefined);
  return { frames, close: () => req.destroy() };
}

test("streams that ask receive review states at open and each saved change", async () => {
  await withStreamOrigin(await streamServer(), async (origin, server) => {
    const revision = origin.repository.trunkSha;
    const url = streamUrl(server, `&at=${revision}&reviews=1`);
    const pages = [framesOf(url, server.origin), framesOf(url, server.origin)];
    const unasked = framesOf(
      streamUrl(server, `&at=${revision}`),
      server.origin,
    );
    const reviewFrames = (page: (typeof pages)[number]) =>
      page.frames.filter(({ event }) => event === storyReviewStatesEvent);
    try {
      for (const page of pages)
        await expect
          .poll(() => page.frames[0])
          .toEqual({
            event: storyReviewStatesEvent,
            data: {
              projects: expect.objectContaining({
                "open-dough": {
                  stories: {},
                  serverInstance: expect.any(String) as unknown,
                  sequence: 0,
                },
              }) as unknown,
            },
          });
      const save = (body: string) =>
        rawRequest({
          url: `${server.baseURL}${storyReviewStateEndpoint}?id=open-dough`,
          method: "POST",
          headers: {
            Origin: server.origin,
            "Content-Type": "application/json",
            "Content-Length": String(Buffer.byteLength(body)),
          },
          body,
        });
      expect((await save(JSON.stringify({ identity }))).status).toBe(400);
      expect(
        (await save(JSON.stringify({ identity, reviewed: true }))).status,
      ).toBe(200);

      for (const page of pages)
        await expect
          .poll(() => reviewFrames(page).slice(1))
          .toEqual([
            {
              event: storyReviewStatesEvent,
              data: {
                projects: {
                  "open-dough": {
                    stories: {
                      [identity]: { reviewedAt: expect.any(String) as unknown },
                    },
                    serverInstance: expect.any(String) as unknown,
                    sequence: 1,
                  },
                },
              },
            },
          ]);
      const framesBeforeLaterRevision = unasked.frames.length;
      await expect
        .poll(() => unasked.frames.slice(framesBeforeLaterRevision)[0])
        .toEqual({
          event: "message",
          data: expect.objectContaining({
            revision,
            changed: false,
          }) as unknown,
        });
      expect(reviewFrames(unasked)).toEqual([]);
    } finally {
      for (const page of pages) page.close();
      unasked.close();
    }
  });
});
