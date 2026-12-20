import { writeFileSync } from "node:fs";
import { beforeEach, expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { removeConfiguredProject } from "../../server/projectConfiguration.ts";
import { installProjectConfigurationMiddleware } from "../../server/projectConfigurationBoundary.ts";
import { ProjectRefresh } from "../../server/projectRefresh.ts";
import { machineStoryNotesFile, storyNotes } from "../../server/storyNotes.ts";
import { authenticatedStoryNotesReads as read } from "../../src/storyNotesReadSource.ts";
import { startInProcessBoundaryHttp } from "../../test-support/support/inProcessBoundaryHttp.ts";
import { privateSettingsMachine } from "../support/privateSettingsMachine.ts";

const project = "open-dough";
const identity = "SEED-001#keep-notes";
// Two long notes make a 7,246-byte initial JSON answer.
const note = makeMe.aStoryNote.withText("a".repeat(3505)).please();
const otherNote = makeMe.aStoryNote
  .identifiedAs("34800000-0000-4000-8000-000000000002")
  .withText("b".repeat(3505))
  .please();
const stored = makeMe.aStoredStoryNotesDocument
  .withNotes(project, identity, [note, otherNote])
  .withNotes("doughnut", identity, [note, otherNote])
  .please();
let response: Response;

beforeEach(async ({ onTestFinished }) => {
  const request = globalThis.fetch;
  const machine = privateSettingsMachine();
  onTestFinished(machine.close);
  const server = await startInProcessBoundaryHttp(
    {
      name: "dough-project-configuration",
      install: installProjectConfigurationMiddleware(new ProjectRefresh()),
    },
    "production",
  );
  onTestFinished(server.closeHttp);
  onTestFinished(server.closeBoundary);
  writeFileSync(machineStoryNotesFile(), JSON.stringify(stored));

  // Supply the page's origin in Node and observe the actual HTTP body.
  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    headers.set("Origin", server.origin);
    const received = await request(new URL(path, server.origin), {
      ...init,
      headers,
    });
    response = received.clone();
    return received;
  });
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
});

test("the reader receives notes on first read and after an edit, with no body on an unchanged check", async () => {
  const initial = await read(project);
  expect(initial).toEqual({ kind: "notes", notes: stored[project] });
  expect((await response.arrayBuffer()).byteLength).toBe(
    Buffer.byteLength(JSON.stringify(initial)),
  );
  expect(response.headers.get("Cache-Control")).toBe("no-store");

  expect(await read(project, undefined, initial)).toEqual(initial);
  expect(await response.text()).toBe("");
  expect(response.status).toBe(304);
  expect(response.headers.get("Cache-Control")).toBe("no-store");

  const edited = await storyNotes(machineStoryNotesFile(), project, {
    action: "edit",
    identity,
    id: note.id,
    text: "Revised",
  });
  expect(edited).toMatchObject({
    notes: { [identity]: [{ text: "Revised" }, otherNote] },
  });
  expect(await read(project, undefined, initial)).toEqual(edited);
  expect(await response.json()).toEqual(edited);
});

test("a different project sends its own notes even when content is identical", async () => {
  const initial = await read(project);
  const other = await read("doughnut", undefined, initial);
  expect(other).toEqual({ kind: "notes", notes: stored["doughnut"] });
  expect(await response.json()).toEqual(other);
});

test("a deletion answers with the updated notes and needs no body at the next check", async () => {
  const initial = await read(project);
  const removed = await read(
    project,
    {
      action: "delete",
      identity,
      id: note.id,
    },
    initial,
  );
  expect(removed).toEqual({
    kind: "notes",
    notes: { [identity]: [otherNote] },
  });
  expect(await read(project, undefined, removed)).toEqual(removed);
  expect(await response.text()).toBe("");
});

test("an unreadable file supersedes held notes", async () => {
  const initial = await read(project);
  writeFileSync(machineStoryNotesFile(), "{broken");
  expect(await read(project, undefined, initial)).toEqual({
    kind: "unreadable",
  });
});

test("a refresh still requires a configured project", async () => {
  const initial = await read(project);
  removeConfiguredProject(project);
  await expect(read(project, undefined, initial)).rejects.toThrow(
    "The project is not configured.",
  );
});
