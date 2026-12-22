// A production build carries one deployment identity, in its page and in the
// document served beside it; the dev server gives neither. Vite itself builds
// and serves a one-page site here, with a commit reader the case supplies.

import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build, createServer, type InlineConfig, type Rolldown } from "vite";
import { expect, onTestFinished, test } from "vitest";
import { deploymentIdentityPlugin } from "../../server/deploymentIdentityPlugin.ts";

const commit = "3f2a9c41d7e05b68f1c2a4d6e8b09157c3d5e7f9";

async function siteNamedBy(
  readCommit: () => Promise<string>,
): Promise<InlineConfig> {
  const root = await mkdtemp(path.join(tmpdir(), "dough-deployment-identity-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  await writeFile(
    path.join(root, "index.html"),
    "<!doctype html><html><head><title>Site</title></head><body></body></html>",
  );
  return {
    configFile: false,
    logLevel: "silent",
    root,
    build: { write: false },
    plugins: [deploymentIdentityPlugin(readCommit)],
  };
}

test("a build carries its commit in the page and in deployment.json", async () => {
  const site = await siteNamedBy(() => Promise.resolve(commit));

  const { output } = (await build(site)) as Rolldown.RolldownOutput;

  const emitted = (fileName: string) => {
    const file = output.find((candidate) => candidate.fileName === fileName);
    return file?.type === "asset" ? String(file.source) : undefined;
  };
  expect(emitted("index.html")).toContain(
    `<meta name="dough-deployment-identity" content="${commit}">`,
  );
  expect(JSON.parse(emitted("deployment.json") ?? "")).toEqual({
    identity: commit,
  });
});

test("a build that cannot read its commit fails with the reason", async () => {
  const site = await siteNamedBy(() =>
    Promise.reject(new Error("no commit here")),
  );

  await expect(build(site)).rejects.toThrow("no commit here");
});

test("the dev server's page and deployment.json address carry no identity", async () => {
  const site = await siteNamedBy(() => Promise.resolve(commit));
  const server = await createServer({
    ...site,
    server: { host: "127.0.0.1", port: 0 },
  });
  onTestFinished(() => server.close());
  await server.listen();
  const origin = server.resolvedUrls?.local[0] ?? "";
  const answer = async (address: string) =>
    (
      await fetch(new URL(address, origin), {
        headers: { Accept: "text/html" },
      })
    ).text();

  const page = await answer("/");
  expect(page).toContain("<title>Site</title>");
  expect(page).not.toContain("dough-deployment-identity");
  // The address answers with the page, as any unknown one does.
  expect(await answer("/deployment.json")).toBe(page);
});
