// Measures what one visible Dashboard tab costs on this machine's connection.
// Run it on the remote client, from the repository root:
//   node .planning/slice-plans/1017-slow-connection-budgets/live-cost.mjs \
//     --url https://HOST/ --connection "phone hotspot, 4G" [--pairs 3]
//     [--only visits | --only unattended] [--headless]
//     [--throttle DOWN_KBPS,UP_KBPS,LATENCY_MS]
// --throttle has the browser emulate a slower link on top of the real one, for
// comparing builds when no slow link is at hand.
// "unattended" leaves out the terminal window, which needs you. A run that
// stops early still saves what it measured.
//
// Bytes are counted where the browser's TCP connections to the Dashboard host
// cross a loopback pipe: request and response bytes with headers, HTTP/2 or
// WebSocket framing and TLS. The pipe forwards ciphertext, so the origin,
// certificate check and compression stay as they are. IP and TCP headers,
// retransmits and the Tailscale tunnel's own overhead lie outside it.
//
// Category figures are the browser's own encoded response sizes and stay
// apart from those totals. Nothing that names a request, session or terminal
// text is printed or saved.

import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { connect, createServer } from "node:net";
import { arch, platform, release, tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";

const { values: options } = parseArgs({
  options: {
    url: { type: "string" },
    connection: { type: "string", default: "not stated" },
    pairs: { type: "string", default: "3" },
    only: { type: "string", default: "all" },
    seconds: { type: "string", default: "60" },
    headless: { type: "boolean", default: false },
    throttle: { type: "string" },
  },
});
if (!options.url) throw new Error("--url https://HOST/ is required");
const target = new URL(options.url);
const targetPort = Number(target.port || 443);
const windowMs = Math.max(60, Number(options.seconds)) * 1000;
const throttle = options.throttle
  ? (([down, up, latency]) => ({ down, up, latency }))(
      options.throttle.split(",").map(Number),
    )
  : undefined;
const viewport = { width: 1280, height: 800 };
// The opening is over once no read awaits an answer for this long. A longer
// wait would keep adding the background reads of a busy Board.
const quietMs = 2_000;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- The byte counter: every socket, open or closed, counted once.
const sockets = [];
const pipe = createServer((client) => {
  const counted = { up: 0, down: 0, opened: performance.now() };
  sockets.push(counted);
  const server = connect(targetPort, target.hostname);
  client.on("data", (chunk) => (counted.up += chunk.length));
  server.on("data", (chunk) => (counted.down += chunk.length));
  client.pipe(server).pipe(client);
  for (const [one, other] of [
    [client, server],
    [server, client],
  ]) {
    one.on("error", () => other.destroy());
    one.on("close", () => other.destroy());
  }
});
await new Promise((resolve) => pipe.listen(0, "127.0.0.1", resolve));
const wire = () => ({
  up: sockets.reduce((sum, one) => sum + one.up, 0),
  down: sockets.reduce((sum, one) => sum + one.down, 0),
  sockets: sockets.map(({ up, down }) => ({ up, down })),
});

// ---- The browser's account of the same traffic, by category.
const streamTypes = new Set(["EventSource", "WebSocket"]);
function categoryOf(url, type) {
  const { host, pathname, searchParams } = new URL(url);
  if (host !== target.host) return "other origin (not counted)";
  if (type === "EventSource") return "event stream";
  if (pathname.startsWith("/assets/")) {
    if (pathname.endsWith(".js")) return "scripts";
    if (pathname.endsWith(".css")) return "styles";
    return "fonts and images";
  }
  if (type === "Document") return "page";
  if (pathname === "/__authenticated-read") {
    if (searchParams.has("sessions")) return "Sessions reads";
    return "Board reads";
  }
  if (/notes/i.test(pathname)) return "notes";
  if (pathname.startsWith("/__agent-terminal")) return "terminal HTTP";
  if (pathname.startsWith("/__agent-launch")) return "Sessions reads";
  if (pathname.endsWith("/ci-follow-up")) return "CI status";
  if (pathname.startsWith("/__project-configuration"))
    return "project settings and review states";
  if (type === "Image" || /avatar|icon/.test(pathname))
    return "fonts and images";
  return "other background";
}

const requests = new Map();
let shown = {};
let counts = {};
let lastRead = 0;
let atLastRead;
let buildNames = new Set();
const add = (store, key, amount) => (store[key] = (store[key] ?? 0) + amount);
// Waiting for an answer. One whose bytes have stopped is over even when the
// browser never reports its end, as for a body the page leaves unread.
const opening = () =>
  [...requests.values()].some((one) => !one.stream && !one.answered);

async function observe(page) {
  requests.clear();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  if (throttle)
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      downloadThroughput: (throttle.down * 1000) / 8,
      uploadThroughput: (throttle.up * 1000) / 8,
      latency: throttle.latency,
    });
  const credit = (one, bytes) => {
    one.bytes += bytes;
    add(shown, one.category, bytes);
    if (!one.stream) noteRead();
  };
  const noteRead = () => {
    lastRead = performance.now();
    atLastRead = snapshot();
  };
  cdp.on("Network.requestWillBeSent", ({ requestId, request, type }) => {
    if (!request.url.startsWith("http")) return;
    const category = categoryOf(request.url, type);
    // A new page ends the last one's requests without reporting their end.
    if (type === "Document") requests.clear();
    if (category === "scripts")
      buildNames.add(new URL(request.url).pathname.split("/").at(-1));
    requests.set(requestId, {
      category,
      stream: streamTypes.has(type),
      bytes: 0,
    });
    add(counts, "requests", 1);
  });
  cdp.on("Network.responseReceived", ({ requestId, response, type }) => {
    const one = requests.get(requestId);
    if (!one) return;
    one.stream ||= streamTypes.has(type);
    one.answered = true;
    if (response.fromDiskCache || one.fromCache)
      add(counts, "answered from cache", 1);
    else if (response.status === 304) add(counts, "revalidated (304)", 1);
    if (!response.fromDiskCache) credit(one, response.encodedDataLength);
  });
  cdp.on("Network.requestServedFromCache", ({ requestId }) => {
    const one = requests.get(requestId);
    if (one) one.fromCache = true;
  });
  cdp.on("Network.dataReceived", ({ requestId, encodedDataLength }) => {
    const one = requests.get(requestId);
    if (one) credit(one, encodedDataLength);
  });
  const ended = (requestId, total) => {
    const one = requests.get(requestId);
    if (!one) return;
    if (total > one.bytes) credit(one, total - one.bytes);
    requests.delete(requestId);
    if (!one.stream) noteRead();
  };
  cdp.on("Network.loadingFinished", ({ requestId, encodedDataLength }) =>
    ended(requestId, encodedDataLength),
  );
  cdp.on("Network.loadingFailed", ({ requestId }) => ended(requestId, 0));
  cdp.on("Network.eventSourceMessageReceived", ({ eventName }) =>
    add(counts, `stream events: ${eventName || "message"}`, 1),
  );
  cdp.on("Network.webSocketCreated", () => add(counts, "terminal sockets", 1));
  const frame = (name) => (event) => {
    add(counts, `terminal frames ${name}`, 1);
    const text = event.response.payloadData;
    const size =
      event.response.opcode === 2
        ? Buffer.byteLength(text, "base64")
        : Buffer.byteLength(text);
    add(counts, `terminal decoded B ${name}`, size);
  };
  cdp.on("Network.webSocketFrameSent", frame("sent"));
  cdp.on("Network.webSocketFrameReceived", frame("received"));
}

function snapshot() {
  return { ...wire(), shown: { ...shown }, counts: { ...counts } };
}

const less = (after, before) =>
  Object.fromEntries(
    Object.entries(after)
      .map(([key, value]) => [key, value - (before[key] ?? 0)])
      .filter(([, value]) => value !== 0)
      .sort(([, a], [, b]) => b - a),
  );

function cost(before, after, elapsedMs) {
  const up = after.up - before.up;
  const down = after.down - before.down;
  const byCategory = less(after.shown, before.shown);
  const inCounter = Object.entries(byCategory)
    .filter(([name]) => !name.startsWith("other origin"))
    .reduce((sum, [, bytes]) => sum + bytes, 0);
  return {
    elapsedSeconds: Number((elapsedMs / 1000).toFixed(2)),
    up,
    down,
    total: up + down,
    bytesPerMinute: Math.round(((up + down) * 60_000) / elapsedMs),
    browserReportedDown: byCategory,
    downNotAttributed: down - inCounter,
    counts: less(after.counts, before.counts),
    perSocket: after.sockets
      .map((one, at) => {
        const was = before.sockets[at];
        return {
          socket: at + 1,
          openedInWindow: was === undefined,
          up: one.up - (was?.up ?? 0),
          down: one.down - (was?.down ?? 0),
        };
      })
      .filter((one) => one.up + one.down > 0),
  };
}

async function settled() {
  const limit = performance.now() + 240_000;
  while (opening() || performance.now() - lastRead < quietMs) {
    if (performance.now() > limit)
      throw new Error(
        `The opening reads did not settle within 4 minutes. Open: ${JSON.stringify([...requests.values()])}. Last read ${Math.round(performance.now() - lastRead)} ms ago.`,
      );
    await sleep(100);
  }
}

// ---- A visit: navigation to a readable, selectable Backlog card.
async function visit(page, navigate) {
  const card = page
    .getByRole("region", { name: "Board" })
    .getByRole("region", { name: "Backlog", exact: true })
    .getByRole("article")
    .first();
  const heading = card.getByRole("heading", { level: 3 }).first();
  const before = snapshot();
  lastRead = performance.now();
  const start = performance.now();
  await navigate();
  await heading.waitFor({ state: "visible", timeout: 240_000 });
  await heading.click({ trial: true, timeout: 240_000 });
  const usableMs = performance.now() - start;
  const atUsable = snapshot();
  await heading.click();
  await page.waitForFunction(
    (element) => element?.classList.contains("story-card-selected"),
    await card.elementHandle(),
  );
  const selectedMs = performance.now() - start;
  await settled();
  const settledMs = lastRead - start;
  const result = {
    usableSeconds: Number((usableMs / 1000).toFixed(2)),
    selectedSeconds: Number((selectedMs / 1000).toFixed(2)),
    settledSeconds: Number((settledMs / 1000).toFixed(2)),
    untilUsable: cost(before, atUsable, usableMs),
    untilSettled: cost(before, atLastRead, settledMs),
  };
  // The next visit starts with nothing selected and nothing pending.
  await heading.click();
  lastRead = performance.now();
  await settled();
  return result;
}

async function openBrowser() {
  const profile = mkdtempSync(join(tmpdir(), "dashboard-live-cost-"));
  const context = await chromium.launchPersistentContext(profile, {
    headless: options.headless,
    viewport,
    args: [
      "--disable-quic",
      `--host-resolver-rules=MAP ${target.hostname}:${targetPort} 127.0.0.1:${pipe.address().port}`,
    ],
  });
  const page = context.pages()[0] ?? (await context.newPage());
  await observe(page);
  return {
    page,
    version: context.browser()?.version() ?? "unknown",
    close: async () => {
      await context.close();
      rmSync(profile, { recursive: true, force: true });
    },
  };
}

// ---- Link facts, without addresses or names.
async function handshakes() {
  const times = [];
  for (let at = 0; at < 5; at += 1) {
    const start = performance.now();
    await new Promise((resolve, reject) => {
      const probe = connect(targetPort, target.hostname, () => {
        probe.destroy();
        resolve();
      });
      probe.on("error", reject);
    });
    times.push(Math.round(performance.now() - start));
  }
  return times;
}
function tailscalePath() {
  for (const command of [
    "tailscale",
    "/Applications/Tailscale.app/Contents/MacOS/Tailscale",
  ]) {
    try {
      const status = JSON.parse(
        execFileSync(command, ["status", "--json"], {
          stdio: ["ignore", "pipe", "ignore"],
        }),
      );
      const named = (one) => one.DNSName?.replace(/\.$/, "") === target.hostname;
      if (named(status.Self)) return "LOCAL: this machine hosts the Dashboard";
      const peer = Object.values(status.Peer ?? {}).find(named);
      if (!peer) return "not a Tailscale peer";
      return peer.CurAddr ? "direct" : `relayed through ${peer.Relay}`;
    } catch {
      // Try the next place the command may be.
    }
  }
  return "unknown: the tailscale command is unavailable";
}

// ---- The run.
const result = { visits: [], windows: {} };
let browser;

async function report() {
  const cold = result.visits[0].cold.untilSettled;
  const figures = {
    measuredAt: new Date().toISOString(),
    build: [...buildNames].filter((name) => name.startsWith("index-")),
    browser: `Chromium ${browser.version}`,
    client: `${platform()} ${release()} ${arch()}`,
    viewport,
    visible: await browser.page.evaluate(() => document.visibilityState),
    connection: options.connection,
    throttle,
    path: tailscalePath(),
    tcpHandshakeMs: await handshakes(),
    coldVisitKilobitsPerSecond: Math.round(
      (cold.down * 8) / 1000 / cold.elapsedSeconds,
    ),
    ...result,
  };
  const file = join(process.cwd(), "dashboard-live-cost.json");
  writeFileSync(file, `${JSON.stringify(figures, null, 2)}\n`);
  console.log(`Saved aggregate figures to ${file}`);
  console.table(
    result.visits.flatMap(({ pair, cold, warm }) =>
      Object.entries({ cold, warm }).map(([kind, one]) => ({
        pair,
        kind,
        "usable s": one.usableSeconds,
        "settled s": one.settledSeconds,
        "up B": one.untilSettled.up,
        "down B": one.untilSettled.down,
      })),
    ),
  );
  console.table(
    Object.entries(result.windows).map(([window, one]) => ({
      window,
      seconds: one.elapsedSeconds,
      "up B": one.up,
      "down B": one.down,
      "B/min": one.bytesPerMinute,
    })),
  );
}

try {
  for (let pair = 1; pair <= Number(options.pairs); pair += 1) {
    await browser?.close();
    browser = await openBrowser();
    console.log(`Pair ${pair}: cold visit, then warm refresh...`);
    const { page } = browser;
    const cold = await visit(page, () =>
      page.goto(target.href, { waitUntil: "commit", timeout: 240_000 }),
    );
    const warm = await visit(page, () =>
      page.reload({ waitUntil: "commit", timeout: 240_000 }),
    );
    if (cold.untilSettled.up <= 0 || cold.untilSettled.down <= 0)
      throw new Error("The visit bypassed the byte counter");
    result.visits.push({ pair, cold, warm });
  }
  const { page } = browser;
  const timed = async (name, act = () => sleep(windowMs)) => {
    const before = snapshot();
    const start = performance.now();
    const extra = await act();
    const measured = cost(before, snapshot(), performance.now() - start);
    result.windows[name] = { ...measured, ...extra };
  };

  if (options.only !== "visits") {
    console.log(`Idle: leave the window alone for ${windowMs / 1000} s...`);
    await timed("idle");

    console.log("Watching Sessions until one changes state (10 min at most)...");
    await timed("monitoring setup", async () => {
      const toggle = page.getByRole("button", { name: "Sessions", exact: true });
      if ((await toggle.getAttribute("aria-expanded")) !== "true")
        await toggle.click();
      await settled();
    });
    const tones = () =>
      page.locator("li.sessions-sidebar-session-entry").evaluateAll((rows) =>
        rows.map((row) => [
          row.querySelector("h3")?.textContent ?? "",
          [...row.classList].find((name) => name.startsWith("tone-")) ?? "",
        ]),
      );
    await timed("monitoring", async () => {
      const start = performance.now();
      let last = new Map(await tones());
      let transitions = 0;
      while (
        performance.now() - start < windowMs ||
        (transitions === 0 && performance.now() - start < 600_000)
      ) {
        await sleep(500);
        const now = new Map(await tones());
        for (const [title, tone] of now)
          if (last.has(title) && last.get(title) !== tone) transitions += 1;
        last = now;
      }
      return { transitions };
    });
  }

  if (options.only === "all") {
    const before = snapshot();
    const start = performance.now();
    const ask = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    await ask.question(
      "In the browser window, open the disposable session's terminal and wait for its prompt. Then press Enter here. ",
    );
    ask.close();
    result.windows["terminal setup"] = cost(
      before,
      snapshot(),
      performance.now() - start,
    );
    await timed("terminal", async () => {
      console.log(
        `For ${windowMs / 1000} s, type harmless text into that terminal and watch it come back.`,
      );
      await sleep(windowMs);
    });
  }
} finally {
  if (result.visits.length > 0) await report();
  await browser?.close();
  pipe.close();
}
