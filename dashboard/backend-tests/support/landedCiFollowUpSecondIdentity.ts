// A second Done identity after the follow-up reading case's later landing:
// another agent claims it in Trunk Mode and completes it on trunk.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { agentIdentity } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-identity.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";

export const secondIdentity = "SEED-2#second";
const agent = agentIdentity("Akiho");
const author = { name: agent.agent, email: agent.email };

export const withSecondTrunkCompletion = <Name extends string>(
  history: RepositoryBuilder<Name>,
) =>
  history
    .withRevision("secondClaim", {
      parents: ["later"],
      agentProfiles: [
        makeMe.anAgentProfile
          .executing({ name: "Akiho", identity: secondIdentity, mode: "trunk" })
          .please(),
      ],
      author,
    })
    .withRevision("secondDone", {
      author,
      doneRecords: [
        makeMe.aDoneRecord
          .with({
            identity: secondIdentity,
            title: "Story B",
            completedAt: "2026-11-11T00:00:00.000Z",
            agent: agent.agent,
          })
          .please(),
      ],
      remove: [`.planning/${agent.path}`],
    });
