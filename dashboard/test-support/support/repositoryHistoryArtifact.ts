// The run keeps a prepared Git history. Each fixture materializes a private
// checkout and origin from that history before adding its own revisions.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  prepareRepositorySnapshot,
  registerPreparedPrefix,
} from "../../../Distribution/tests/support/repository-fixture.mjs";
import type { RepositoryDescription } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { requestRunArtifact } from "./runArtifacts.ts";

export function repositoryHistoryArtifact(
  key: string,
  description: RepositoryDescription,
) {
  registerPreparedPrefix({
    description,
    locate: () => requestRunArtifact(key),
  });
  return [
    key,
    {
      create: () => mkdtempSync(path.join(tmpdir(), `dough-${key}-`)),
      prepare: (directory: string) =>
        prepareRepositorySnapshot(directory, description),
    },
  ] as const;
}
