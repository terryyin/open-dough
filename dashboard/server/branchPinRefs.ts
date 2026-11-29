import { randomUUID } from "node:crypto";
import { defaultGitOutputLimit, runGitUntilClosed } from "./gitRunner.ts";

// Servers can share a Review repository while keeping independent admissions.
export class BranchPinRefs {
  private readonly prefix = `refs/open-dough/board-pins/${randomUUID()}/`;
  private readonly kept = new Map<string, ReadonlySet<string>>();

  async keep(repository: string, heads: ReadonlySet<string>): Promise<void> {
    const previous = this.kept.get(repository) ?? new Set<string>();
    const commands = [
      ...Array.from(heads)
        .filter((head) => !previous.has(head))
        .map((head) => `update ${this.prefix}${head}\0${head}\0\0`),
      ...Array.from(previous)
        .filter((head) => !heads.has(head))
        .map((head) => `delete ${this.prefix}${head}\0\0`),
    ];
    if (commands.length === 0) return;
    // Once started, finish the local transaction independently of who is
    // waiting for its answer. Only a settled transaction updates the registry.
    await runGitUntilClosed(["update-ref", "--stdin", "-z"], {
      cwd: repository,
      maxBuffer: defaultGitOutputLimit,
      env: { GIT_NO_LAZY_FETCH: "1" },
      signal: AbortSignal.timeout(30_000),
      input: commands.join(""),
    });
    if (heads.size === 0) this.kept.delete(repository);
    else this.kept.set(repository, heads);
  }

  async releaseUnused(
    wanted: ReadonlyMap<string, ReadonlySet<string>>,
    updated?: string,
  ): Promise<void> {
    for (const repository of this.kept.keys()) {
      if (repository === updated) continue;
      // A failed cleanup leaves an extra ref, never an extra admission. Keep
      // the registry so that the next admission or close can retry.
      await this.keep(repository, wanted.get(repository) ?? new Set()).catch(
        () => undefined,
      );
    }
  }
}
