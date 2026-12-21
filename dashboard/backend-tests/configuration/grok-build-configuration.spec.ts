// Grok Build configuration keeps the API key in the machine credential file
// and answers the browser with configured or not configured.
import { existsSync, readFileSync, statSync } from "node:fs";
import { afterEach, beforeEach, expect, test } from "vitest";
import { installGrokBuildConfigurationMiddleware } from "../../server/grokBuildConfigurationBoundary.ts";
import { grokBuildCredentialFile } from "../../server/grokBuildCredential.ts";
import {
  privateSettingsMachine,
  type PrivateSettingsMachine,
} from "../support/privateSettingsMachine.ts";
import {
  startInProcessBoundaryHttp,
  type InProcessBoundaryHttp,
} from "../../test-support/support/inProcessBoundaryHttp.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";

let machine: PrivateSettingsMachine;
let server: InProcessBoundaryHttp;
beforeEach(async () => {
  machine = privateSettingsMachine();
  server = await startInProcessBoundaryHttp(
    {
      name: "dough-grok-build-configuration",
      install: installGrokBuildConfigurationMiddleware,
    },
    "production",
  );
});
afterEach(async () => {
  try {
    await server.closeBoundary();
    await server.closeHttp();
  } finally {
    machine.close();
  }
});

const key = "grok-synthetic-private-boundary-084";

test("Grok Build configuration stores a private key and reports only that it is configured", async () => {
  const endpoint = `${server.origin}/__grok-build-configuration`;
  const headers = {
    Origin: server.origin,
    "Content-Type": "application/json",
  };
  const absent = await rawRequest({ url: endpoint, method: "GET", headers });
  expect(absent.status).toBe(200);
  expect(JSON.parse(absent.body)).toEqual({ configured: false });

  const saved = await rawRequest({
    url: `${endpoint}/save`,
    method: "POST",
    headers,
    body: JSON.stringify({ apiKey: key }),
  });
  expect(saved.status).toBe(200);
  expect(saved.body).not.toContain(key);
  expect(JSON.parse(saved.body)).toEqual({ configured: true });
  const file = grokBuildCredentialFile();
  expect(statSync(file).mode & 0o777).toBe(0o600);
  expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ apiKey: key });

  const present = await rawRequest({ url: endpoint, method: "GET", headers });
  expect(present.body).not.toContain(key);
  expect(JSON.parse(present.body)).toEqual({ configured: true });

  const removed = await rawRequest({
    url: `${endpoint}/remove`,
    method: "POST",
    headers,
    body: "{}",
  });
  expect(JSON.parse(removed.body)).toEqual({ configured: false });
  expect(existsSync(file)).toBe(false);
});
