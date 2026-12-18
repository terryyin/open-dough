// What each browser page a Vitest run still holds answers when the run's
// deadline or an interrupt ends it (./groupVitest.mjs). A case held past its
// own timeout leaves no failure message, so this is the run's only account of
// it: whether the page still runs script, whether each tester's socket still
// answers, and how much processor time each renderer uses while it is asked.
// The three checks start together. An unresponsive sidebar gets one more
// bounded question for its stack before cancellation.
import { setTimeout as delay } from "node:timers/promises";

const answerMs = 1000;
const sampleMs = 500;
// No case registers this mock, so a tester that answers refuses it by name.
const unknownMock = "held-page";

// What `ask` resolves to, or why it has no answer. A question given up here may
// still fail once its page closes; that late failure is already handled.
async function answerOf(ask) {
  const unanswered = new AbortController();
  try {
    return await Promise.race([
      Promise.resolve()
        .then(ask)
        .catch((error) => `failed: ${String(error.message).split("\n")[0]}`),
      delay(answerMs, `no answer in ${String(answerMs)} ms`, {
        signal: unanswered.signal,
      }),
    ]);
  } finally {
    unanswered.abort();
  }
}

// Each renderer process's processor seconds, by process id.
async function rendererTimes(session) {
  const { processInfo } = await session.send("SystemInfo.getProcessInfo");
  return new Map(
    processInfo
      .filter(({ type }) => type === "renderer")
      .map(({ id, cpuTime }) => [id, cpuTime]),
  );
}

async function rendererUse(browser) {
  const session = await browser.newBrowserCDPSession();
  const before = await rendererTimes(session);
  await delay(sampleMs);
  const after = await rendererTimes(session);
  return [...after]
    .map(
      ([id, time]) =>
        `${String(id)}: ${(time - (before.get(id) ?? 0)).toFixed(2)} s`,
    )
    .join(", ");
}

async function socketAnswer(rpc) {
  try {
    await rpc.resolveManualMock(unknownMock);
  } catch (error) {
    if (!error.message.includes(unknownMock)) throw error;
  }
  return "answered";
}

// Plan 1011. The frame URL identifies the file. Vitest assigns another
// identifier to its socket. Read it while the page still answers.
const sidebar =
  "/sessions/recently-done-sessions-sidebar-three-lists-mount.spec.ts";
const watched = new WeakMap();

async function attach(page, frame) {
  const tester = await frame.evaluate(
    () => globalThis.__vitest_browser_runner__.testerId,
  );
  const session = await page.context().newCDPSession(page);
  // Vitest reuses the same page for later files.
  function release(detached) {
    if (detached !== frame) return;
    page.off("framedetached", release);
    watched.delete(page);
    void session.detach().catch(() => {});
  }
  page.on("framedetached", release);
  if (frame.isDetached()) {
    release(frame);
    return "frame already detached";
  }
  const scripts = new Map();
  session.on("Debugger.scriptParsed", ({ scriptId, url }) => {
    const file = URL.parse(url)?.pathname.split("/").pop();
    if (file) scripts.set(scriptId, file);
  });
  await session.send("Debugger.enable");
  return { tester, session, scripts };
}

export const sidebarReporter = {
  onTestCaseReady(test) {
    const file = test.module.moduleId;
    if (!file.endsWith(sidebar)) return;
    for (const page of test.project.browser?.provider?.pages?.values() ?? []) {
      const frame = page
        .frames()
        .find(
          (candidate) =>
            URL.parse(candidate.url())?.searchParams.get("iframeId") === file,
        );
      if (!frame) continue;
      const connection =
        watched.get(page)?.connection ?? answerOf(() => attach(page, frame));
      watched.set(page, { connection, name: test.name });
    }
  },
};

async function pausedStack({ session, scripts }) {
  const paused = new Promise((resolve) =>
    session.once("Debugger.paused", resolve),
  );
  await session.send("Debugger.pause");
  const { callFrames } = await paused;
  return (
    callFrames
      .slice(0, 8)
      .map(({ functionName, location }) => {
        const file = scripts.get(location.scriptId) ?? "unknown";
        return `${functionName || "(anonymous)"} at ${file}:${location.lineNumber + 1}:${location.columnNumber + 1}`;
      })
      .join(" <- ") || "no JS frames"
  );
}

async function sidebarEvidence(page, script, testers) {
  const view = watched.get(page);
  if (!view || !testers.some((file) => file.endsWith(sidebar))) return "";
  const probe = await view.connection;
  const last = `, last reported start: ${view.name}`;
  if (typeof probe === "string") return `${last}, debugger: ${probe}`;
  const identity = `${last}, tester ${probe.tester}`;
  if (script === "answered") return identity;
  // Only interrupt JavaScript after the runner has decided to cancel.
  try {
    return `${identity}, stack: ${await answerOf(() => pausedStack(probe))}`;
  } finally {
    void probe.session.detach().catch(() => {});
  }
}

async function projectPages(project) {
  const { provider, state } = project.browser ?? {};
  if (!provider?.browser || !provider.pages.size) return [];
  const pages = [...provider.pages.values()].map(async (page) => {
    // The page's frames are known here even when it no longer answers. One
    // that has not navigated yet has no URL.
    const testers = page
      .frames()
      .map((frame) => URL.parse(frame.url())?.searchParams.get("iframeId"))
      .filter(Boolean);
    const script = await answerOf(() => page.evaluate("'answered'"));
    return `page of ${testers.join(", ") || "no tester"}, script: ${script}${await sidebarEvidence(page, script, testers)}`;
  });
  const testers = [...state.testers].map(async ([id, rpc]) => {
    const socket = await answerOf(() => socketAnswer(rpc));
    return `tester ${id} socket: ${socket}`;
  });
  return Promise.all([
    ...pages,
    ...testers,
    answerOf(() => rendererUse(provider.browser)).then(
      (use) => `renderer processor time in ${String(sampleMs)} ms: ${use}`,
    ),
  ]);
}

export async function printHeldPages(vitest) {
  const lines = (await Promise.all(vitest.projects.map(projectPages))).flat();
  for (const line of lines) console.error(`Held at the deadline: ${line}`);
}
