import { realpathSync } from "node:fs";
import { productionSeedProjects } from "../server/projectConfigurationSeed.ts";
import { publishCommittedOrigin } from "./committedOrigin.ts";
import type { DashboardServer } from "./support/dashboardServer.ts";
import { expectServedHomesReach } from "./support/fixtureOriginRoute.ts";
import { catalogOrigin } from "./support/catalogProjectOrigin.ts";

// Use the installed checkout's origin for browser reads on this server,
// without changing the checkout or the origin that native Git uses.
export async function serveInstalledCatalogProject(
  { github, home }: DashboardServer,
  projectId: string,
) {
  const project = productionSeedProjects.find(({ id }) => id === projectId);
  if (project === undefined)
    throw new Error(`Project ${projectId} is missing from the catalog.`);
  const { origin: repoDir, trunk } = catalogOrigin(
    realpathSync(home),
    project.id,
  );
  const revision = trunk();
  await publishCommittedOrigin(github, {
    repoDir,
    repository: project.repository,
    revision,
    follows: true,
    branch: project.ref,
  });
  expectServedHomesReach(github, project.repository, revision, project.ref);
}

export const serveInstalledOpenDough = (server: DashboardServer) =>
  serveInstalledCatalogProject(server, "open-dough");
