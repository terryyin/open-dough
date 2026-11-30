// Retained Board text is eligible only at revisions this process has heard.
import { chmodSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { PinnedTexts } from "../../server/pinnedTexts.ts";
import { RetainedAnswers } from "../../server/retainedAnswers.ts";
import { reviewRepositoryPath } from "../../server/reviewRepositoryStorage.ts";
import { RevisionMemo } from "../../server/revisionMemo.ts";
import {
  backlogPath,
  git,
  opened,
  published,
} from "../review/verifiedOriginTrunkCase.ts";

const source = makeMe.aPublishedSource.openDough.please();
const text = "# Product backlog\nPublished at the verified pin.\n";
const pins = (retained: RetainedAnswers) =>
  new PinnedTexts(new RevisionMemo(retained));

async function retainedBacklog() {
  vi.stubEnv("GIT_CONFIG_COUNT", "1");
  vi.stubEnv("GIT_CONFIG_KEY_0", "fetch.unpackLimit");
  vi.stubEnv("GIT_CONFIG_VALUE_0", "10000");
  const { repository, signal, read } = await opened(published(text), source);
  const revision = repository.revisions.published;
  await expect(read()).resolves.toMatchObject({ kind: "verified", revision });

  const file = (reader: PinnedTexts) =>
    reader.reader(source, revision, signal)(backlogPath);
  const store = (name = "retained") =>
    new RetainedAnswers({ directory: path.join(repository.fixture, name) });
  const writer = pins(store());
  writer.heardNamed(source, revision);
  await expect(file(writer)).resolves.toBe(text);

  return {
    revision,
    file,
    store,
    corruptBacklog: () => {
      const review = reviewRepositoryPath(source);
      const oid = git(review, "rev-parse", `${revision}:${backlogPath}`);
      const blob = path.join(review, "objects", oid.slice(0, 2), oid.slice(2));
      chmodSync(blob, 0o600);
      writeFileSync(blob, "Corrupt loose object");
    },
  };
}

test("a new reader that heard the pin answers retained text when the local blob is unreadable", async () => {
  const { corruptBacklog, file, revision, store } = await retainedBacklog();
  corruptBacklog();
  const later = pins(store());
  later.heardNamed(source, revision);
  await expect(file(later)).resolves.toBe(text);
});

test("a different retained directory reads the local blob even at a heard pin", async () => {
  const { corruptBacklog, file, revision, store } = await retainedBacklog();
  corruptBacklog();
  const other = pins(store("other-retained"));
  other.heardNamed(source, revision);
  await expect(file(other)).rejects.toMatchObject({ kind: "unavailable" });
});

test("an unheard pin reads local bytes and writes its answer again", async () => {
  const { file, store, revision } = await retainedBacklog();
  const retained = store();
  const kept = vi.spyOn(retained, "kept");
  await expect(file(pins(retained))).resolves.toBe(text);
  expect(kept).toHaveBeenCalledWith(
    `${source.repository}\0${revision}\0${backlogPath}\0local-record`,
    text,
  );
});

test("an unheard pin's read failure leaves its retained answer available for a later heard pin", async () => {
  const { corruptBacklog, file, revision, store } = await retainedBacklog();
  corruptBacklog();
  await expect(file(pins(store()))).rejects.toMatchObject({
    kind: "unavailable",
  });

  const heard = pins(store());
  heard.heardNamed(source, revision);
  await expect(file(heard)).resolves.toBe(text);
});
