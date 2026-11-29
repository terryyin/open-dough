// Real local upload admission: a request the launch boundary refuses writes
// nothing to the machine server's attachment files.
import { existsSync } from "node:fs";
import { beforeEach, expect, test } from "vitest";
import {
  launchAttachmentEmpty,
  launchAttachmentTooLarge,
  launchAttachmentUnsupportedType,
} from "../../src/launchAttachments.ts";
import { rawRequest } from "../../test-support/support/rawHttp.ts";
import {
  attachmentsRoot,
  keptClaudeSession,
  keptCodexSession,
  startSessionAttachmentBoundary,
  type SessionAttachmentBoundary,
} from "./sessionAttachmentBoundary.ts";

let boundary: SessionAttachmentBoundary;

beforeEach(async () => {
  boundary = await startSessionAttachmentBoundary();
});

test("session upload enforces origin, known session, image type and bounded body before writing", async () => {
  const url = boundary.attachmentUrl(await keptClaudeSession());
  const requests = [
    { url, method: "GET", status: 405, error: "Only POST is accepted." },
    {
      url,
      origin: "https://other.example",
      method: "GET",
      status: 403,
      error: "This endpoint refuses cross-origin requests.",
    },
    {
      url,
      origin: "https://other.example",
      status: 403,
      error: "This endpoint refuses cross-origin requests.",
    },
    {
      url: boundary.attachmentUrl("missing"),
      status: 404,
      error: "This dashboard launched no such session for this project.",
    },
    {
      url,
      type: "application/pdf",
      body: "not an image",
      status: 415,
      error: launchAttachmentUnsupportedType,
    },
    { url, status: 400, error: launchAttachmentEmpty },
    {
      url,
      body: "x".repeat(12 * 1024 * 1024),
      status: 413,
      error: launchAttachmentTooLarge,
    },
  ];
  for (const { url, origin, method, type, body, status, error } of requests) {
    const response = await rawRequest({
      url,
      method: method ?? "POST",
      headers: {
        Origin: origin ?? boundary.dashboard,
        "Content-Type": type ?? "image/png",
        "Content-Length": String(body?.length ?? 0),
      },
      ...(body === undefined ? {} : { body }),
    });
    expect(response.status).toBe(status);
    expect(JSON.parse(response.body)).toEqual({ error });
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(existsSync(attachmentsRoot())).toBe(false);
  }
  expect(boundary.claude.claudeAttaches()).toEqual([]);
});

test("an unavailable native session cannot store a pasted image", async () => {
  const { session } = await keptCodexSession("native-thread-id");
  boundary.observe({ kind: "unavailable" });
  const response = await rawRequest({
    url: boundary.attachmentUrl(session.sessionId, "codex"),
    method: "POST",
    headers: { Origin: boundary.dashboard, "Content-Type": "image/png" },
    body: "image bytes",
  });
  expect(response.status).toBe(410);
  expect(JSON.parse(response.body)).toEqual({
    error: "This conversation is no longer available in Codex.",
  });
  expect(existsSync(attachmentsRoot())).toBe(false);
});
