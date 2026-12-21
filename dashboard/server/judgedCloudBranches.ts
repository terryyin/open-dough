// Which launches' branches need no new judgement yet: one judged at a trunk
// revision rests until trunk's revision changes or five minutes pass. Only
// this process remembers it, so a restart judges every branch again.
const restMs = 5 * 60 * 1000;

export class JudgedCloudBranches {
  private readonly last = new Map<string, { revision: string; at: number }>();

  constructor(private readonly now: () => number) {}

  note(launch: string, revision: string): void {
    this.last.set(launch, { revision, at: this.now() });
  }

  rests(launch: string, revision: string): boolean {
    const judged = this.last.get(launch);
    return judged?.revision === revision && this.now() - judged.at < restMs;
  }
}
