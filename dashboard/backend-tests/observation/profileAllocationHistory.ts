// Published profile changes for the allocation history cases.

import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { RepositoryBuilder } from "../../../Distribution/tests/support/repositoryTestData.mjs";
import { renderAgentProfile } from "../../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";

const agents = ".planning/agents";
export const yui = `${agents}/yui-chan.json`;
export const akiho = `${agents}/akiho-chan.json`;
export const sola = `${agents}/sola-chan.json`;
export const rina = `${agents}/rina-chan.json`;
export const maki = `${agents}/maki-chan.json`;
const priorMaki = `${agents}/prior-maki.json`;
const profiles = (...names: string[]) =>
  names.map((name) => makeMe.anAgentProfile.preparing({ name }).please());
const allocator = {
  name: "Current Allocator",
  email: "allocator@example.test",
  date: "2026-09-23T08:30:00Z",
};
const rinaText = renderAgentProfile(
  makeMe.anAgentProfile.preparing({ name: "Rina" }).please(),
);
const makiText = renderAgentProfile(
  makeMe.anAgentProfile.preparing({ name: "Maki" }).please(),
);
const older = {
  ...allocator,
  name: "Older Allocator",
  date: "2026-09-22T08:30:00Z",
};
const changes = makeMe.aRepository
  .withRevision("older", {
    agentProfiles: profiles("Yui", "Rina"),
    committer: older,
    files: { [priorMaki]: makiText },
  })
  .withRevision("vacated", { remove: [yui] })
  .withRevision("allocated", {
    agentProfiles: profiles("Yui", "Sola"),
    committer: allocator,
  })
  .withRevision("edited", {
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({ name: "Yui", identity: "SEED-001#work", mode: "trunk" })
        .please(),
    ],
  })
  .withRevision("renamed", { remove: [priorMaki], files: { [maki]: makiText } })
  .withRevision("pinned", {
    agentProfiles: profiles("Akiho"),
    committer: { ...allocator, name: "\u00a0", date: "2026-09-24T08:30:00Z" },
  })
  .withRevision("later", { remove: [yui, sola, rina] })
  .withRevision("readded", {
    files: { [rina]: rinaText },
    committer: { ...allocator, name: "Replacement Allocator" },
  });
const edits = Array.from(Array(11).keys(), (index) => `edit-${index + 1}`);
export const profileAllocationHistory = edits
  .reduce<RepositoryBuilder<string>>(
    (history, name, index) =>
      history.withRevision(name, {
        files: { [rina]: `${rinaText}\n`.repeat(index + 1) },
      }),
    changes,
  )
  .withRevision("left", {
    parents: ["edit-11"],
    files: { [rina]: `${rinaText}\n` },
  })
  .withRevision("right", {
    parents: ["older"],
    files: { [rina]: `${rinaText}\n\n` },
  })
  .withRevision("merged", {
    parents: ["left", "right"],
    files: { [rina]: `${rinaText}\n\n\n` },
  })
  .please();
