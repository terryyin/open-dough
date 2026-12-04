// What a scenario's starting conditions published for each project, for its
// outcomes to compare with; each scenario starts with its own.
import type { ObservedRequest } from "../../dashboard/test-support/originObservation.ts";

type Publication = {
  revision: string;
  requests: readonly ObservedRequest[];
};

export class Published {
  readonly #byProject = new Map<string, Publication>();

  record(project: string, revision: string, requests: ObservedRequest[] = []) {
    this.#byProject.set(project, { revision, requests });
  }

  of(project: string): Publication {
    const publication = this.#byProject.get(project);
    if (publication === undefined) {
      throw new Error(
        `No starting condition of this scenario published ${project}.`,
      );
    }
    return publication;
  }
}
