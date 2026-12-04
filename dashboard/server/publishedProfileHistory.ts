// Published execution-profile history: profile blob texts, each head's `-G`
// profile-path query, and one bulk patch read at a pin that answers those
// queries for commits it reaches with the same added/removed-line matching.
import { isFullObjectId, type GitOutput } from "./gitRunner.ts";

export type PublishedProfileHistory = {
  readonly profileTextsAt: (
    path: string,
    revisions: readonly string[],
  ) => Promise<ReadonlyMap<string, string>>;
  // Profile paths at `head` mentioning `identity`: a pinned history answers
  // every head through the pin's one profile read; otherwise the head's own
  // query.
  readonly storyProfilePaths: (
    head: string,
    directory: string,
    identity: string,
  ) => Promise<readonly string[]>;
};

export type ProfileHistorySources = {
  // The verified full trunk ID of a multi-story read.
  readonly pin?: string | undefined;
  // Reuses a read at full object IDs; stdin tells batch queries apart.
  readonly read: (
    revisions: readonly string[],
    args: readonly string[],
    input?: string,
  ) => Promise<GitOutput>;
  // Reuses a graph walk only once the graph is known to be complete.
  readonly graphAt: (
    revisions: readonly string[],
    args: readonly string[],
  ) => Promise<GitOutput>;
  readonly complete: () => Promise<boolean>;
  readonly orderedAt: (head: string) => Promise<readonly string[]>;
  readonly isAncestor: (
    ancestor: string,
    descendant: string,
  ) => Promise<boolean>;
};

// cat-file --batch prints a header, that many UTF-8 bytes, then a newline.
function printedBlobs(printed: string): ReadonlyMap<string, string> {
  const bytes = Buffer.from(printed, "utf8");
  const blobs = new Map<string, string>();
  let at = 0;
  while (at < bytes.length) {
    const headerEnd = bytes.indexOf("\n", at);
    if (headerEnd === -1) break;
    const [object = "", type, size] = bytes
      .toString("utf8", at, headerEnd)
      .split(" ");
    if (type !== "blob") break;
    const end = headerEnd + 1 + Number(size);
    blobs.set(object, bytes.toString("utf8", headerEnd + 1, end));
    at = end + 1;
  }
  return blobs;
}

type ProfileChange = {
  readonly commit: string;
  readonly path: string;
  readonly changed: readonly string[];
};

// Inherits rename and textconv behavior from the same configuration as the
// `-G` query; merges print no patch there or here.
const profileChangeArgs = (pin: string, directory: string) => [
  "log",
  "--full-history",
  "--no-ext-diff",
  "--no-color",
  "--src-prefix=a/",
  "--dst-prefix=b/",
  "--format=%x00%H",
  "--unified=0",
  "-p",
  pin,
  "--",
  directory,
];

// A patch header names `a/`/`b/` paths, C-quoted like `--name-only` output.
const unprefixed = (name: string) =>
  name.startsWith('"') ? `"${name.slice(3)}` : name.slice(2);

// Each file patch's added and removed lines, attributed to its commit and to
// the path `--name-only` prints: the new name, or the old one when deleted.
function profileChanges(printed: string): ProfileChange[] {
  const changes: { commit: string; path: string; changed: string[] }[] = [];
  let commit = "";
  let oldName = "";
  let current: (typeof changes)[number] | undefined;
  let inHunk = false;
  for (const line of printed.split("\n")) {
    if (line.startsWith("\0") || line.startsWith("diff --git ")) {
      if (line.startsWith("\0")) commit = line.slice(1);
      current = undefined;
      inHunk = false;
    } else if (inHunk) {
      if (line.startsWith("+") || line.startsWith("-"))
        current?.changed.push(line.slice(1));
    } else if (line.startsWith("--- ")) oldName = line.slice(4);
    else if (line.startsWith("+++ ")) {
      const name = line.slice(4) === "/dev/null" ? oldName : line.slice(4);
      current = { commit, path: unprefixed(name), changed: [] };
      changes.push(current);
    } else if (line.startsWith("@@")) inHunk = true;
  }
  return changes;
}

export function publishedProfileHistory(
  sources: ProfileHistorySources,
): PublishedProfileHistory {
  const parsed = new Map<string, Promise<ProfileChange[]>>();
  const changesAt = (pin: string, directory: string) => {
    const key = JSON.stringify([pin, directory]);
    const existing = parsed.get(key);
    if (existing !== undefined) return existing;
    const pending = sources
      .read([pin], profileChangeArgs(pin, directory))
      .then(({ stdout }) => profileChanges(stdout));
    pending.catch(() => parsed.delete(key));
    parsed.set(key, pending);
    return pending;
  };
  const matchingProfilePaths = async (
    head: string,
    directory: string,
    identity: string,
  ) => {
    const escaped = identity.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return (
      await sources.graphAt(
        [head],
        [
          "log",
          "--full-history",
          "--format=",
          "--name-only",
          `-G${escaped}`,
          head,
          "--",
          directory,
        ],
      )
    ).stdout.split("\n");
  };
  // Distinct matching paths at `head`. The pin's read serves a head only on a
  // complete graph that reaches it from the immutable pin; otherwise the
  // head's own `-G` query answers.
  const profilePathsWithin = async (
    pin: string,
    head: string,
    directory: string,
    identity: string,
  ) => {
    const served =
      [pin, head].every(isFullObjectId) &&
      (await sources.complete()) &&
      (head === pin || (await sources.isAncestor(head, pin)));
    if (!served) {
      const own = await matchingProfilePaths(head, directory, identity);
      return [...new Set(own.filter(Boolean))];
    }
    const [changes, reachable] = await Promise.all([
      changesAt(pin, directory),
      head === pin
        ? undefined
        : sources.orderedAt(head).then((c) => new Set(c)),
    ]);
    const paths = changes
      .filter(({ commit }) => reachable?.has(commit) ?? true)
      .filter(({ changed }) => changed.some((line) => line.includes(identity)))
      .map(({ path }) => path);
    return [...new Set(paths)];
  };
  return {
    async profileTextsAt(path, revisions) {
      const checked = (
        await sources.read(
          revisions,
          ["cat-file", "--batch-check"],
          revisions.map((revision) => `${revision}:${path}\n`).join(""),
        )
      ).stdout.split("\n");
      const profileAt = new Map<string, string>();
      for (const [index, revision] of revisions.entries()) {
        const [object = "", type] = (checked[index] ?? "").split(" ");
        if (type === "blob") profileAt.set(revision, object);
      }
      const distinct = [...new Set(profileAt.values())];
      const blobs =
        distinct.length === 0
          ? new Map<string, string>()
          : printedBlobs(
              (
                await sources.read(
                  distinct,
                  ["cat-file", "--batch"],
                  distinct.map((object) => `${object}\n`).join(""),
                )
              ).stdout,
            );
      return new Map(
        [...profileAt].map(([revision, object]) => [
          revision,
          blobs.get(object) ?? "",
        ]),
      );
    },
    storyProfilePaths: (head, directory, identity) =>
      sources.pin === undefined
        ? matchingProfilePaths(head, directory, identity)
        : profilePathsWithin(sources.pin, head, directory, identity),
  };
}
