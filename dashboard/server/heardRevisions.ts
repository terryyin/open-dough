// A bounded set of revisions named by this process's observations. The
// memo's default scope lets reads reuse answers by repository. Verified
// Board admission scopes its own set to the configured project and ref.

import type { PublishedSource } from "../src/publishedSource.ts";

// Far more than one Dashboard session typically observes.
const heardLimit = 500;

export class HeardRevisions {
  private readonly heard = new Set<string>();

  constructor(
    private readonly scope = (source: PublishedSource) => source.repository,
  ) {}

  private key(source: PublishedSource, revision: string) {
    return `${this.scope(source)}\0${revision}`;
  }

  named(source: PublishedSource, revision: string): void {
    const key = this.key(source, revision);
    this.heard.delete(key);
    this.heard.add(key);
    while (this.heard.size > heardLimit) {
      const oldest = this.heard.values().next().value;
      if (oldest === undefined) {
        break;
      }
      this.heard.delete(oldest);
    }
  }

  has(source: PublishedSource, revision: string): boolean {
    return this.heard.has(this.key(source, revision));
  }
}
