// Story branch heads the local authenticated read boundary
// (`./authenticatedRead.ts`) verified at origin and observed locally.
// A read at a branch head is answered only for a head remembered here for
// that branch, so the browser can never name a commit of its own choosing:
// every head it may read at is one this boundary found the branch naming.

import type { PublishedSource } from "../src/publishedSource.ts";
import { BranchPinRefs } from "./branchPinRefs.ts";
import { reviewRepositoryPath } from "./reviewRepositoryStorage.ts";

// In memory, per launched server, and bounded: a head found once stays
// readable while a page still shows it, even after the branch moves on.
const rememberedHeadLimit = 500;

type Head = { readonly branch: string; readonly head: string };
type Remembered = { readonly repository: string; readonly head: string };

export class BranchHeads {
  private heads = new Map<string, Remembered>();
  private readonly pins = new BranchPinRefs();
  private pending = Promise.resolve();

  constructor(private readonly limit = rememberedHeadLimit) {}

  private static key(source: PublishedSource, branch: string, head: string) {
    return `${source.repository}\0${branch}\0${head}`;
  }

  // Remember only reported heads from a verified Board observation. Git
  // keeps each commit until the last admission using it ages out.
  async remember(
    source: PublishedSource,
    reported: readonly Head[],
    signal: AbortSignal,
  ): Promise<void> {
    signal.throwIfAborted();
    if (reported.length === 0) return;
    const repository = reviewRepositoryPath(source);
    const saving = this.inOrder(async () => {
      signal.throwIfAborted();
      const next = new Map(this.heads);
      for (const { branch, head } of reported) {
        const key = BranchHeads.key(source, branch, head);
        next.delete(key);
        next.set(key, { repository, head });
      }
      const excess = Math.max(0, next.size - this.limit);
      for (const key of Array.from(next.keys()).slice(0, excess))
        next.delete(key);

      const wanted = new Map<string, Set<string>>();
      for (const pin of next.values()) {
        const matching = wanted.get(pin.repository) ?? new Set<string>();
        matching.add(pin.head);
        wanted.set(pin.repository, matching);
      }
      await this.pins.keep(repository, wanted.get(repository) ?? new Set());
      this.heads = next;
      await this.pins.releaseUnused(wanted, repository);
    });
    const listening = new AbortController();
    const departed = new Promise<void>((resolve) => {
      signal.addEventListener(
        "abort",
        () => {
          resolve();
        },
        { once: true, signal: listening.signal },
      );
    });
    try {
      await Promise.race([saving, departed]);
      signal.throwIfAborted();
    } finally {
      listening.abort();
    }
  }

  close(): Promise<void> {
    return this.inOrder(() => {
      this.heads.clear();
      return this.pins.releaseUnused(new Map());
    });
  }

  private inOrder(change: () => Promise<void>): Promise<void> {
    const operation = this.pending.then(change);
    this.pending = operation.catch(() => undefined);
    return operation;
  }

  // Whether this boundary found `branch` naming `head`.
  resolved(source: PublishedSource, branch: string, head: string): boolean {
    return this.heads.has(BranchHeads.key(source, branch, head));
  }
}
