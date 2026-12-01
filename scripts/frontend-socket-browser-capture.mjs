// Browser-side telemetry for the temporary frontend socket capture.
import { readFile, statfs } from "node:fs/promises";
import { freemem, tmpdir } from "node:os";

const apiPath = "/__vitest_browser_api__";
const preparationEvents = ["ack:prepare", "response:prepare"];
const timeoutMessage = "Cannot connect to the server in 60 seconds";
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export const errorCode = (value) =>
  value?.match(/\b(?:ERR_[A-Z0-9_]{1,64}|E[A-Z0-9]{2,16})\b/)?.[0];

export function socketIdentity(url) {
  if (!URL.canParse(url, "http://localhost")) {
    return undefined;
  }
  const { pathname, searchParams } = new URL(url, "http://localhost");
  const role = searchParams.get("type");
  const rpcId = searchParams.get("rpcId");
  const sessionId = searchParams.get("sessionId");
  if (
    pathname !== apiPath ||
    !["tester", "orchestrator"].includes(role) ||
    !uuid.test(rpcId ?? "") ||
    !uuid.test(sessionId ?? "")
  ) {
    return undefined;
  }
  return { role, rpcId, sessionId };
}

async function availableBytes(directory) {
  const { bsize, bavail } = await statfs(directory);
  return bsize * bavail;
}

export async function sampleResources(record, browser, page) {
  const cdp = await browser.newBrowserCDPSession();
  const sample = async () => {
    const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
    const renderers = processInfo.filter(({ type }) => type === "renderer");
    const onLinux = process.platform === "linux";
    const rendererMemory = onLinux
      ? await Promise.all(
          renderers.slice(0, 16).map(async ({ id }) => {
            const status = await readFile(`/proc/${id}/status`, "utf8").catch(
              () => "",
            );
            const kilobytes = (key) => {
              const value = status.match(
                new RegExp(`^${key}:\\s*(\\d+)`, "m"),
              )?.[1];
              return value === undefined ? undefined : Number(value);
            };
            return {
              pid: id,
              residentKb: kilobytes("VmRSS"),
              sharedKb: kilobytes("RssShmem"),
            };
          }),
        )
      : undefined;
    record("resources", {
      page,
      renderers: renderers.length,
      rendererMemory,
      runnerFreeMemory: freemem(),
      tmpFreeBytes: await availableBytes(tmpdir()),
      sharedFreeBytes: onLinux
        ? await availableBytes("/dev/shm").catch(() => undefined)
        : undefined,
    });
  };
  const observe = () =>
    void sample().catch(() =>
      record("capture-error", { phase: "resources", page }),
    );
  const timer = setInterval(observe, 30_000).unref();
  browser.once("disconnected", () => clearInterval(timer));
  observe();
}

export async function observePage(record, page, pageId) {
  const cdp = await page.context().newCDPSession(page);
  const sockets = new Map();
  cdp.on("Network.webSocketCreated", ({ requestId, url }) => {
    const identity = socketIdentity(url);
    if (!identity) {
      return;
    }
    const details = { page: pageId, socket: requestId, ...identity };
    sockets.set(requestId, details);
    record("browser-created", details);
  });
  cdp.on("Network.webSocketWillSendHandshakeRequest", ({ requestId }) => {
    const details = sockets.get(requestId);
    if (details) {
      record("browser-handshake", details);
    }
  });
  cdp.on(
    "Network.webSocketHandshakeResponseReceived",
    ({ requestId, response }) => {
      const details = sockets.get(requestId);
      if (details) {
        record("browser-handshake-status", {
          ...details,
          status: response.status,
        });
      }
    },
  );
  cdp.on("Network.webSocketFrameError", ({ requestId, errorMessage }) => {
    const details = sockets.get(requestId);
    if (details) {
      record("browser-frame-error", {
        ...details,
        code: errorCode(errorMessage),
      });
    }
  });
  cdp.on("Network.webSocketClosed", ({ requestId }) => {
    const details = sockets.get(requestId);
    if (details) {
      record("browser-closed", details);
      sockets.delete(requestId);
    }
  });
  cdp.on("Network.loadingFailed", ({ errorText }) => {
    const code = errorCode(errorText);
    if (code === "ERR_INSUFFICIENT_RESOURCES" || code === "ERR_OUT_OF_MEMORY") {
      record("browser-resource-error", { page: pageId, code });
    }
  });
  await cdp.send("Network.enable");
  await page.exposeBinding(
    "__openDoughTesterPreparation",
    ({ frame }, data) => {
      if (
        frame === page.mainFrame() ||
        !preparationEvents.includes(data?.event) ||
        !uuid.test(data.rpcId ?? "") ||
        !uuid.test(data.sessionId ?? "")
      ) {
        return;
      }
      const path =
        typeof data.iframe === "string"
          ? data.iframe.match(
              /(?:^|\/)(dashboard\/frontend-tests\/[A-Za-z0-9_./-]{1,240}\.spec\.ts)$/,
            )?.[1]
          : undefined;
      const outcome = ["timeout", "other-error", "success"].includes(
        data.outcome,
      )
        ? data.outcome
        : undefined;
      const browserAt = Number.isSafeInteger(data.browserAt)
        ? data.browserAt
        : undefined;
      record(data.event, {
        page: pageId,
        rpcId: data.rpcId,
        sessionId: data.sessionId,
        path,
        outcome,
        browserAt,
      });
    },
  );
  await page.addInitScript(
    ({ events, timeout }) => {
      const original = BroadcastChannel.prototype.postMessage;
      BroadcastChannel.prototype.postMessage = function (data) {
        const result = Reflect.apply(original, this, [data]);
        const state = globalThis.__vitest_browser_runner__;
        if (state?.type === "tester" && events.includes(data?.event)) {
          const browserAt = Date.now();
          queueMicrotask(() => {
            void globalThis
              .__openDoughTesterPreparation({
                event: data.event,
                rpcId: state.testerId,
                sessionId: state.sessionId,
                iframe: state.iframeId,
                browserAt,
                outcome:
                  data.event === "response:prepare"
                    ? data.error === timeout
                      ? "timeout"
                      : data.error
                        ? "other-error"
                        : "success"
                    : undefined,
              })
              .catch(() => {});
          });
        }
        return result;
      };
    },
    { events: preparationEvents, timeout: timeoutMessage },
  );
}
