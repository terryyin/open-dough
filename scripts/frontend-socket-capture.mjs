// Temporary passive capture for the hosted Vitest tester startup diagnosis.
import { errorMonitor } from "node:events";
import { appendFileSync, statSync } from "node:fs";
import { playwright } from "@vitest/browser-playwright";
import {
  errorCode,
  observePage,
  sampleResources,
  socketIdentity,
} from "./frontend-socket-browser-capture.mjs";

const captureLimit = 8 * 1024 * 1024;

function boundedRecorder(file) {
  let bytes;
  try {
    bytes = statSync(file, { throwIfNoEntry: false })?.size ?? 0;
  } catch {
    bytes = captureLimit;
  }
  return (event, details = {}) => {
    if (bytes >= captureLimit) {
      return;
    }
    const at = Date.now();
    const line = `${JSON.stringify({ at, event, ...details })}\n`;
    const size = Buffer.byteLength(line);
    try {
      if (bytes + size + 128 > captureLimit) {
        appendFileSync(
          file,
          `${JSON.stringify({ at, event: "capture-limit" })}\n`,
          { mode: 0o600 },
        );
        bytes = captureLimit;
      } else {
        appendFileSync(file, line, { mode: 0o600 });
        bytes += size;
      }
    } catch {
      // A failed evidence write must not change the test result.
      bytes = captureLimit;
    }
  };
}

function upgradeCapture(record) {
  let nextUpgrade = 0;
  return {
    name: "observe-frontend-tester-upgrades",
    configureServer({ httpServer }) {
      httpServer?.prependListener("upgrade", (request, socket) => {
        const identity = socketIdentity(request.url ?? "");
        if (!identity) {
          return;
        }
        const details = { upgrade: ++nextUpgrade, ...identity };
        record("server-upgrade", details);
        const connection = socket;
        const write = connection.write;
        const end = connection.end;
        const observeStatus = (first) => {
          const prefix =
            typeof first === "string"
              ? first.slice(0, 16)
              : Buffer.isBuffer(first)
                ? first.subarray(0, 16).toString("ascii")
                : "";
          const status = prefix.match(/^HTTP\/1\.[01] (\d{3})/)?.[1];
          if (status) {
            record("server-upgrade-status", {
              ...details,
              status: Number(status),
            });
            connection.write = write;
            connection.end = end;
          }
        };
        connection.write = function (...args) {
          observeStatus(args[0]);
          return Reflect.apply(write, this, args);
        };
        connection.end = function (...args) {
          observeStatus(args[0]);
          return Reflect.apply(end, this, args);
        };
        connection.once(errorMonitor, (error) =>
          record("server-error", { ...details, code: errorCode(error.code) }),
        );
        connection.once("close", (hadError) =>
          record("server-close", { ...details, hadError }),
        );
      });
    },
  };
}

/**
 * @param {string | undefined} file
 * @returns {{ plugins: import("vite").Plugin[], provider: typeof playwright }}
 */
export function frontendSocketCapture(file) {
  if (!file) {
    return { plugins: [], provider: playwright };
  }
  const record = boundedRecorder(file);
  const browsers = new WeakSet();
  let nextPage = 0;
  record("capture-start");
  return {
    plugins: [upgradeCapture(record)],
    provider(options) {
      const base = playwright(options);
      return {
        ...base,
        providerFactory(project) {
          const instance = base.providerFactory(project);
          const open = instance.openBrowserPage.bind(instance);
          instance.openBrowserPage = async (...args) => {
            const page = await open(...args);
            const pageId = ++nextPage;
            const browser = page.context().browser();
            if (browser && !browsers.has(browser)) {
              browsers.add(browser);
              browser.once("disconnected", () =>
                record("browser-disconnected", { page: pageId }),
              );
              void sampleResources(record, browser, pageId).catch(() =>
                record("capture-error", { phase: "resources", page: pageId }),
              );
            }
            page.once("close", () => record("page-close", { page: pageId }));
            page.once("crash", () => record("page-crash", { page: pageId }));
            await observePage(record, page, pageId).catch(() =>
              record("capture-error", { phase: "page", page: pageId }),
            );
            return page;
          };
          return instance;
        },
      };
    },
  };
}
