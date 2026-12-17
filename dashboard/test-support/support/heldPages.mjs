// What each browser page a Vitest run still holds answers when the run's
// deadline or an interrupt ends it (./groupVitest.mjs). A case held past its
// own timeout leaves no failure message, so this is the run's only account of
// it: whether the page still runs script, whether each tester's socket still
// answers, and how much processor time each renderer uses while it is asked.
// The run is cancelled only after this account, so every question is asked at
// once and none is awaited longer than `answerMs`.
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
    return `page of ${testers.join(", ") || "no tester"}, script: ${script}`;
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
