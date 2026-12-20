// What a browser moves over its Dashboard connection: a loopback TCP port in
// front of the Dashboard counts the bytes of every socket in both directions,
// open ones included. It reads no content and keeps none. Headers, chunk
// framing and event streams are inside the count; TCP/IP headers are outside.
//
// Beside it, the browser's own response sizes tell the data reads apart from
// the assets. They are part of the same bytes, so never add them to the count.

import { once } from "node:events";
import { connect, createServer, type AddressInfo, type Socket } from "node:net";
import { expect, type Page, type Request } from "@playwright/test";
import { untilPageAnsweredButChangeWaits } from "../../dashboard/test-support/pageRequestNotes.ts";

export async function countBrowserTraffic(dashboardURL: string) {
  const target = new URL(dashboardURL);
  const sockets = new Set<Socket>();
  let moved = 0;
  const track = (socket: Socket, other: Socket) => {
    sockets.add(socket);
    socket.on("data", (chunk) => {
      moved += chunk.length;
    });
    socket.on("error", () => other.destroy());
    socket.on("close", () => {
      sockets.delete(socket);
      other.destroy();
    });
  };
  const server = createServer((browser) => {
    const dashboard = connect(Number(target.port), target.hostname);
    track(browser, dashboard);
    track(dashboard, browser);
    browser.pipe(dashboard).pipe(browser);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  return {
    baseURL: `http://127.0.0.1:${String(port)}`,
    // Starts a window; the answer reads the bytes moved since it started.
    startWindow() {
      const before = moved;
      return () => moved - before;
    },
    async close() {
      const closed = once(server, "close");
      server.close();
      for (const socket of sockets) socket.destroy();
      await closed;
    },
  };
}

const isEventStream = (request: Request) =>
  request.resourceType() === "eventsource";
const isDataRead = (request: Request) =>
  request.resourceType() === "fetch" &&
  !new URL(request.url()).pathname.startsWith("/assets/");

export function watchResponses(page: Page) {
  const unfinished = new Set<Request>();
  let streaming = false;
  const dataReads: Promise<number>[] = [];
  page.on("request", (request) => {
    if (request.isNavigationRequest()) streaming = false;
    if (!isEventStream(request)) unfinished.add(request);
  });
  page.on("response", (response) => {
    if (isEventStream(response.request())) streaming = response.ok();
  });
  page.on("requestfailed", (request) => unfinished.delete(request));
  page.on("requestfinished", (request) => {
    unfinished.delete(request);
    if (isDataRead(request))
      dataReads.push(
        request
          .sizes()
          .then((sizes) => sizes.responseHeadersSize + sizes.responseBodySize),
      );
  });
  return {
    // The page's event stream is open, every other response has arrived whole,
    // and the answers led the page to no further request.
    async settled() {
      await expect
        .poll(async () => {
          await untilPageAnsweredButChangeWaits(page);
          return { streaming, unfinished: unfinished.size };
        })
        .toEqual({ streaming: true, unfinished: 0 });
    },
    // Starts a window; the answer adds up the data reads completed since.
    startWindow() {
      const from = dataReads.length;
      return async () =>
        (await Promise.all(dataReads.slice(from))).reduce(
          (total, bytes) => total + bytes,
          0,
        );
    },
  };
}

// Counts the messages the page's event stream delivers, as the browser decodes
// them: confirmations that `revision` is unchanged, and every other message by
// its event name, apart from one that only repeats the last of its name. Watch
// before the page opens; no content leaves the watcher.
export async function watchStreamMessages(page: Page, revision: string) {
  const counts = new Map<string, number>();
  const last = new Map<string, string>();
  const browser = await page.context().newCDPSession(page);
  browser.on("Network.eventSourceMessageReceived", ({ eventName, data }) => {
    const repeated = last.get(eventName) === data;
    last.set(eventName, data);
    const name = isUnchanged(data, revision)
      ? "unchanged"
      : `${eventName}${repeated ? " repeated" : ""}`;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  });
  await browser.send("Network.enable");
  return {
    // Starts a window; the answer counts the messages delivered since.
    startWindow() {
      const before = new Map(counts);
      return () =>
        Object.fromEntries(
          [...counts]
            .map(([name, count]) => [name, count - (before.get(name) ?? 0)])
            .filter(([, count]) => count !== 0),
        ) as Record<string, number>;
    },
  };
}

function isUnchanged(data: string, revision: string) {
  const message = JSON.parse(data) as { changed?: boolean; revision?: string };
  return message.changed === false && message.revision === revision;
}
