// Whether published history has closed a story: its done record exists at a
// revision. An unreadable history rejects; it never reads as an answer.
import path from "node:path";
import { doneRecordFileName } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-done-record.mjs";
import type { PublishedSource } from "../src/publishedSource.ts";
import { runGit, type GitCall } from "./gitRunner.ts";
import { doneRecordDirectoryOf } from "./recordsBesideBacklog.ts";

export async function storyClosedAt(
  source: PublishedSource,
  identity: string,
  revision: string,
  call: GitCall,
): Promise<boolean> {
  const record = path.posix.join(
    doneRecordDirectoryOf(source),
    doneRecordFileName(identity),
  );
  const { stdout } = await runGit(
    ["ls-tree", "--name-only", revision, "--", record],
    call,
  );
  return stdout !== "";
}
