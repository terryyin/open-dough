// Shared published dependency stories and project for startup and recovery
// cases.
import { identityA, identityB } from "./workspace-publication-fixtures.mjs";

export const consumer = { identity: identityA, href: "seeds/A.md#a" };
export const supplier = { identity: identityB, href: "seeds/B.md#b" };
export const projectOf = (trunk) => ({
  directory: trunk.integration,
  inputDirectory: trunk.fixture,
});
