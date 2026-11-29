// The files the machine server retains for an admitted session upload.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, expect, test } from "vitest";
import { launchAttachmentNameHeader } from "../../src/launchAttachments.ts";
import {
  listedMachineDirs,
  pngA,
  pngB,
} from "../../test-support/support/launchAttachmentFixtures.ts";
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

test("successful requests keep numbered images and a storage refusal keeps the existing file", async () => {
  const sessionId = await keptClaudeSession();
  const upload = (image: Buffer, name: string) =>
    fetch(boundary.attachmentUrl(sessionId), {
      method: "POST",
      headers: {
        Origin: boundary.dashboard,
        "Content-Type": "image/png",
        [launchAttachmentNameHeader]: name,
      },
      body: new Uint8Array(image),
    });
  const directory = path.join(attachmentsRoot(), "claude", sessionId);
  for (const [index, image] of [pngA, pngB].entries()) {
    const response = await upload(image, "../pasted.png");
    expect(response.status).toBe(200);
    const stored = path.join(directory, `${String(index + 1)}-pasted.png`);
    expect(await response.json()).toEqual({ path: stored });
    expect(readFileSync(stored)).toEqual(image);
  }
  const concurrent = await Promise.all([
    upload(pngA, "front.png"),
    upload(pngB, "back.png"),
  ]);
  for (const [index, response] of concurrent.entries()) {
    expect(response.status).toBe(200);
    const stored = (await response.json()) as { path: string };
    expect(readFileSync(stored.path)).toEqual(index === 0 ? pngA : pngB);
  }
  const files = listedMachineDirs(directory);
  expect(files.map((name) => name.split("-")[0])).toEqual(["1", "2", "3", "4"]);

  const blocked = await keptClaudeSession();
  const blockingRecord = path.join(attachmentsRoot(), "claude", blocked);
  writeFileSync(blockingRecord, "keep this existing file");
  const refused = await fetch(boundary.attachmentUrl(blocked), {
    method: "POST",
    headers: { Origin: boundary.dashboard, "Content-Type": "image/png" },
    body: new Uint8Array(pngA),
  });
  expect(refused.status).toBe(503);
  expect(await refused.json()).toEqual({
    error: "The image could not be stored.",
  });
  expect(readFileSync(blockingRecord, "utf8")).toBe("keep this existing file");
  expect(readFileSync(path.join(directory, "1-pasted.png"))).toEqual(pngA);
});

test("an opaque host session ID cannot select a storage path component", async () => {
  const { session } = await keptCodexSession("../another/session");
  const response = await fetch(
    boundary.attachmentUrl(session.sessionId, "codex"),
    {
      method: "POST",
      headers: { Origin: boundary.dashboard, "Content-Type": "image/png" },
      body: new Uint8Array(pngA),
    },
  );
  expect(response.status).toBe(200);
  const key = createHash("sha256").update(session.sessionId).digest("hex");
  const stored = path.join(
    attachmentsRoot(),
    "codex",
    `~${key}`,
    "1-image.png",
  );
  expect(await response.json()).toEqual({ path: stored });
  expect(readFileSync(stored)).toEqual(pngA);
});
