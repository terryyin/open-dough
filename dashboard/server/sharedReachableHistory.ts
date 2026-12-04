// Ancestry and authorship between full object IDs answered from one shared
// parent graph. Each new head adds only the commits its earlier heads do not
// reach, so a request asks Git once per distinct head instead of per query.
import type { GitOutput } from "./gitRunner.ts";

export type ReachableHistorySources = {
  // Reads `rev-list --topo-order --parents --format=%ae --stdin` for the stdin.
  readonly read: (input: string) => Promise<GitOutput>;
  // A head's `rev-list --topo-order`, which author answers follow.
  readonly orderedAt: (head: string) => Promise<readonly string[]>;
};

type Node = {
  readonly parents: readonly string[];
  readonly author: string;
  readonly generation: number;
};

// Answers `undefined` when the graph cannot be read, so the caller keeps its
// own Git query.
export function sharedReachableHistory({
  read,
  orderedAt,
}: ReachableHistorySources) {
  const nodes = new Map<string, Node>();
  const heads: string[] = [];
  const loads = new Map<string, Promise<boolean>>();
  const add = (stdout: string) => {
    const lines = stdout.split("\n");
    const rows: [string, string][] = [];
    for (let at = 0; lines[at]?.startsWith("commit ") === true; at += 2)
      rows.push([lines[at]?.slice(7) ?? "", lines[at + 1] ?? ""]);
    const fresh = new Map<string, Node>();
    for (const [row, author] of rows.reverse()) {
      const [commit = "", ...parents] = row.split(" ");
      let generation = 0;
      for (const parent of parents) {
        const known = fresh.get(parent) ?? nodes.get(parent);
        if (known === undefined) return false;
        generation = Math.max(generation, known.generation + 1);
      }
      fresh.set(commit, { parents, author, generation });
    }
    for (const [commit, node] of fresh)
      if (!nodes.has(commit)) nodes.set(commit, node);
    return true;
  };
  const load = (head: string): Promise<boolean> => {
    if (nodes.has(head)) return Promise.resolve(true);
    const existing = loads.get(head);
    if (existing !== undefined) return existing;
    const known = [...heads];
    const pending = read([head, ...known.map((h) => `^${h}`), ""].join("\n"))
      .then(({ stdout }) => add(stdout) && nodes.has(head))
      .catch(() => false)
      .then((loaded) => {
        loads.delete(head);
        if (loaded) heads.push(head);
        return loaded;
      });
    loads.set(head, pending);
    return pending;
  };
  const reaches = (ancestor: string, descendant: string) => {
    const target = nodes.get(ancestor);
    if (target === undefined) return false;
    const seen = new Set<string>();
    const queue = [descendant];
    for (let commit = queue.pop(); commit !== undefined; commit = queue.pop()) {
      if (commit === ancestor) return true;
      const node = nodes.get(commit);
      if (node === undefined || node.generation <= target.generation) continue;
      for (const parent of node.parents)
        if (!seen.has(parent)) {
          seen.add(parent);
          queue.push(parent);
        }
    }
    return false;
  };
  return {
    isAncestor: async (
      ancestor: string,
      descendant: string,
    ): Promise<boolean | undefined> =>
      (await load(descendant)) ? reaches(ancestor, descendant) : undefined,
    // `rev-list --topo-order --parents --author=<email>` at `head`, filtered
    // from that head's topological order without walking it again.
    authoredAt: async (head: string, email: string) => {
      if (!(await load(head))) return undefined;
      const found = [];
      for (const commit of await orderedAt(head)) {
        const node = nodes.get(commit);
        if (node === undefined) return undefined;
        if (node.author === email)
          found.push({ commit, parents: node.parents });
      }
      return found;
    },
  };
}
