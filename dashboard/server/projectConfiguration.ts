// The local dashboard server owns one saved project list for its launch mode.
// Only ENOENT permits seeding; unreadable files stay untouched and admit no project.
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  projectConfigurationDocumentName,
  projectsSchema,
} from "./configuredProjectDocument.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { ProjectSettings } from "../src/projectConfiguration.ts";
import { ProjectInputProblem } from "../src/projectInput.ts";
import { inspectClientConfiguration } from "./clientConfigurationInspection.ts";
import { productionSeedProjects } from "./projectConfigurationSeed.ts";
import { replaceFile } from "./fileReplacement.ts";
import { machineDashboardPath } from "./machineHome.ts";

export type ProjectEnvironment = "development" | "production";
export type ConfiguredProject = PublishedSource & {
  readonly localPath: string;
};

let environment: ProjectEnvironment | undefined;
let configurationFile: string | undefined;
let projects: readonly ConfiguredProject[] = [];
let problem: string | undefined;

export function projectConfigurationFile(next: ProjectEnvironment): string {
  return machineDashboardPath(projectConfigurationDocumentName(next));
}

// Synchronous replacement serializes writes in this server, including startup.
// Temporary-file cleanup never changes the predecessor when a write fails.
function writeConfiguration(
  file: string,
  saved: readonly ConfiguredProject[],
): void {
  mkdirSync(path.dirname(file), { recursive: true });
  replaceFile(file, `${JSON.stringify(saved, null, 2)}\n`);
}

function withVisibility(
  {
    hidden,
    ...project
  }: Omit<ConfiguredProject, "hidden"> & {
    readonly hidden?: boolean | undefined;
  },
  nextHidden = hidden,
): ConfiguredProject {
  return nextHidden ? { ...project, hidden: true } : project;
}

// The list an environment starts with when it has no saved file yet.
export function seededProjects(
  next: ProjectEnvironment,
): readonly ConfiguredProject[] {
  return next === "production" ? productionSeedProjects : [];
}

export function initializeProjectConfiguration(next: ProjectEnvironment): void {
  const file = projectConfigurationFile(next);
  if (environment !== undefined && environment !== next)
    throw new Error("A dashboard server cannot use both project environments.");
  if (configurationFile === file) return;
  environment = next;
  configurationFile = file;
  projects = [];
  problem = undefined;
  try {
    let text: string;
    try {
      text = readFileSync(file, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      const initial = seededProjects(next);
      writeConfiguration(file, initial);
      projects = initial;
      return;
    }
    projects = projectsSchema
      .parse(JSON.parse(text))
      .map((project) => withVisibility(project));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    problem = `The dashboard project configuration could not be read: ${file}. ${reason}`;
  }
}

// A server hosted in a reusable process owns its configuration until it closes.
export function mountProjectConfiguration(
  next: ProjectEnvironment,
): () => void {
  if (environment === next) {
    throw new Error("The dashboard project configuration is already mounted.");
  }
  initializeProjectConfiguration(next);
  let closed = false;
  return () => {
    if (closed) return;
    closed = true;
    environment = undefined;
    configurationFile = undefined;
    projects = [];
    problem = undefined;
  };
}

// The project environment this server keeps its list in, once initialized.
export function projectEnvironment(): ProjectEnvironment | undefined {
  return environment;
}

export function configuredProjects(): readonly ConfiguredProject[] {
  return projects;
}

export function configuredProject(id: string): ConfiguredProject | undefined {
  return configuredProjects().find((project) => project.id === id);
}

// The name the developer knows a project by: its configured label, or its ID
// when it is not configured.
export function projectLabel(id: string): string {
  return configuredProject(id)?.label ?? id;
}

// Published-source reads exclude local machine configuration.
export function publishedProjects(): readonly PublishedSource[] {
  if (problem !== undefined) throw new Error(problem);
  return configuredProjects().map(
    ({ id, label, repository, ref, backlogPath, hidden }) => ({
      id,
      label,
      repository,
      ref,
      backlogPath,
      ...(hidden ? { hidden: true } : {}),
    }),
  );
}

// Settings reads expose configured identities, checkout paths, and each
// project's own Client configuration inspection from that checkout alone.
export function projectSettings(): readonly ProjectSettings[] {
  if (problem !== undefined) throw new Error(problem);
  return configuredProjects().map(({ id, localPath }) => ({
    id,
    localPath,
    clientConfiguration: inspectClientConfiguration(localPath),
  }));
}

// Recheck admission at the synchronous write boundary after asynchronous validation.
export function appendConfiguredProject(project: ConfiguredProject): void {
  if (problem !== undefined) throw new Error(problem);
  if (configurationFile === undefined)
    throw new Error("The dashboard project configuration is not initialized.");
  if (
    projects.some(
      (current) =>
        current.repository.toLowerCase() === project.repository.toLowerCase(),
    )
  ) {
    throw new ProjectInputProblem(
      "githubUrl",
      `${project.repository} is already configured.`,
    );
  }
  if (
    projects.some(
      (current) => current.id.toLowerCase() === project.id.toLowerCase(),
    )
  ) {
    throw new ProjectInputProblem(
      "githubUrl",
      `The project id ${project.id} is already configured. Projects sharing an id would share session records.`,
    );
  }
  const saved = [...projects, project];
  writeConfiguration(configurationFile, saved);
  projects = saved;
}

// Removing configuration never touches a checkout or retained session evidence.
export function removeConfiguredProject(id: string): void {
  if (problem !== undefined) throw new Error(problem);
  if (configurationFile === undefined)
    throw new Error("The dashboard project configuration is not initialized.");
  const saved = projects.filter((project) => project.id !== id);
  writeConfiguration(configurationFile, saved);
  projects = saved;
}

// Hiding or showing updates only this environment's visibility choice.
export function setConfiguredProjectHidden(id: string, hidden: boolean): void {
  if (problem !== undefined) throw new Error(problem);
  if (configurationFile === undefined)
    throw new Error("The dashboard project configuration is not initialized.");
  const saved = projects.map((current) =>
    current.id === id ? withVisibility(current, hidden) : current,
  );
  writeConfiguration(configurationFile, saved);
  projects = saved;
}
