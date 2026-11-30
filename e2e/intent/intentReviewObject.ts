import { execFileSync } from "node:child_process";
import { renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { homeReviewRepository } from "../../dashboard/test-support/support/reviewRepositoryFixture.ts";

// Keep the small fixture's fetched objects loose in the test server's HOME.
export const looseReviewObjects = {
  GIT_CONFIG_COUNT: "1",
  GIT_CONFIG_KEY_0: "fetch.unpackLimit",
  GIT_CONFIG_VALUE_0: "10000",
};

export function damageReviewObject(
  home: string,
  repository: string,
  revision: string,
  file: string,
) {
  const review = homeReviewRepository(home, repository);
  const id = execFileSync(
    "git",
    ["rev-parse", "--verify", `${revision}:${file}`],
    { cwd: review, encoding: "utf8" },
  ).trim();
  const object = path.join(review, "objects", id.slice(0, 2), id.slice(2));
  const backup = `${object}.intent-test-backup`;
  renameSync(object, backup);
  try {
    writeFileSync(object, "Corrupt loose object");
  } catch (error) {
    renameSync(backup, object);
    throw error;
  }
  let restored = false;
  return {
    restore() {
      if (restored) return;
      renameSync(backup, object);
      restored = true;
    },
  };
}
