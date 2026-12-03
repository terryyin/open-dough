// Dev and preview mount the same local boundaries: one Vite configuration
// serves both, and each boundary's plugin installs the same boundary on
// whichever server the mode starts. Vite's HMR, which only dev has, is
// observed by e2e/runtime/production-watcher.spec.ts editing development
// source beside production.

import { randomUUID } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Plugin, PluginOption } from "vite";
import { expect, onTestFinished, test, vi } from "vitest";
import viteConfig from "../../vite.config.mts";
import { followUpStore } from "../../server/ciFollowUpStore.ts";
import { historyStore } from "../../server/landedCiHistoryStore.ts";
import { localBoundaries } from "../../server/localBoundaries.ts";
import { localBoundaryPlugin } from "../../server/localBoundaryPlugin.ts";
import type {
  BoundaryInstall,
  BoundaryMiddlewares,
} from "../../server/localBoundary.ts";
import type { ProjectEnvironment } from "../../server/projectConfiguration.ts";
import { withRestoredEnv } from "../../test-support/support/testEnv.ts";

// These cases compare registrations and install a stand-in boundary without recording incidents.
vi.mock(import("../../server/incidentRecord.ts"), () => ({}));

const pluginNames = (plugins: PluginOption[] | undefined): string[] =>
  (plugins ?? [])
    .flat(Infinity as 1)
    .flatMap((plugin) =>
      plugin !== null && typeof plugin === "object" && "name" in plugin
        ? [plugin.name]
        : [],
    );

test("the one serving configuration delivers the brand icons and mounts every local boundary, in table order", () => {
  if (typeof viteConfig !== "function") throw new Error("A mode-aware config");
  const config = viteConfig({ command: "serve", mode: "development" });
  const names = pluginNames(config.plugins);
  expect(names).toContain("open-dough-brand-assets");
  expect(names.filter((name) => name.startsWith("dough-"))).toEqual(
    localBoundaries().map(({ name }) => name),
  );
});

type ServerHook = (server: never) => Promise<void>;

test("each mode installs the same boundary on its own server and opens its own project environment", async () => {
  const installed: { middlewares: unknown; httpServer: unknown }[] = [];
  const opened: ProjectEnvironment[] = [];
  let closed = 0;
  const install: BoundaryInstall = (middlewares, httpServer) => {
    installed.push({ middlewares, httpServer });
    return () => {
      closed += 1;
    };
  };
  const serverOf = (label: string) => ({
    middlewares: { use: () => undefined } satisfies BoundaryMiddlewares,
    httpServer: { label },
  });
  const dev = serverOf("dev");
  const preview = serverOf("preview");
  const hook = (plugin: Plugin, named: keyof Plugin) =>
    plugin[named] as unknown as ServerHook;
  const open = (environment: ProjectEnvironment) => {
    opened.push(environment);
  };
  const devPlugin = localBoundaryPlugin({ name: "dough-x", install }, open);
  const previewPlugin = localBoundaryPlugin({ name: "dough-x", install }, open);

  await hook(devPlugin, "configureServer")(dev as never);
  await hook(previewPlugin, "configurePreviewServer")(preview as never);
  await (devPlugin.closeServer as () => Promise<void>)();
  await (previewPlugin.closePreviewServer as () => Promise<void>)();

  expect(installed).toEqual([dev, preview]);
  expect(opened).toEqual(["development", "production"]);
  expect(closed).toBe(2);
});

test("preview startup clears both CI ledgers' interrupted writes before the local boundaries open the home", async () => {
  if (typeof viteConfig !== "function") throw new Error("A mode-aware config");
  const plugins = (
    viteConfig({ command: "serve", mode: "production" }).plugins ?? []
  ).flat(Infinity as 1) as Plugin[];
  const names = plugins.map(({ name }) => name);
  const cleanup = names.indexOf("open-dough-ci-ledger-cleanup");
  expect(cleanup).toBeGreaterThanOrEqual(0);
  expect(cleanup).toBeLessThan(
    names.findIndex((name) => name.startsWith("dough-")),
  );
  const home = await mkdtemp(path.join(tmpdir(), "dough-ci-preview-"));
  onTestFinished(() => rm(home, { recursive: true, force: true }));
  onTestFinished(withRestoredEnv({ HOME: home }));
  const documents = [historyStore(home).file, followUpStore(home).file];
  const directory = path.dirname(historyStore(home).file);
  await mkdir(directory, { recursive: true });
  for (const file of documents) {
    await writeFile(file, "{ }\n");
    await writeFile(`${file}.${randomUUID()}.tmp`, '{"partial":');
  }

  await (plugins[cleanup]?.configurePreviewServer as unknown as ServerHook)(
    {} as never,
  );

  expect((await readdir(directory)).sort()).toEqual(
    documents.map((file) => path.basename(file)).sort(),
  );
  for (const file of documents)
    expect(await readFile(file, "utf8")).toBe("{ }\n");
});
