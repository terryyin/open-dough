// Expectations shared by start journeys. The queued identities come from the
// shared description of Stories A and B queued and Ready
// (`queuedReadyRepository`), which the skill tests use too.
import {
  queuedReadyRepository,
  storyA,
  storyB,
  storyPlanPath,
} from "../../../Distribution/tests/support/queued-repository.mjs";

export const queuedIdentity = storyA.identity;
export const queuedTitle = "Prepare the queued start";
export const otherQueuedIdentity = storyB.identity;

// Story A's plan holding `decisions` as its Current decisions.
export const storyAPlanDeciding = (...decisions: readonly string[]) => ({
  [`.planning/${storyPlanPath(storyA)}`]: `# A plan\n\n## Current decisions\n\n${decisions.map((decision) => `- ${decision}\n`).join("")}\n## Ordered slices\n\nExecute the selected startup story.\n`,
});

// Stories A and B Ready, with Story A's published plan holding `decisions`.
export const repositoryDeciding = (...decisions: readonly string[]) =>
  queuedReadyRepository({ files: storyAPlanDeciding(...decisions) }).please();
