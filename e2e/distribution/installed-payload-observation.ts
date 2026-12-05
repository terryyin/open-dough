// Independent observations of a complete installed release; never read the
// installer's managed-file inventory to decide what should have arrived.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import paths from "node:path";
import { pathToFileURL } from "node:url";
import { expect } from "../../dashboard/test-support/support/pageTest.ts";
import { repoRoot } from "../../dashboard/test-support/support/repositoryRoot.ts";
import { fixtureFiles } from "../../Distribution/tests/support/fixture-observation.mjs";
import {
  settingsRelativePath,
  readSettings,
} from "../../Distribution/tests/helpers/host-hook-settings.mjs";

export const hosts = ["codex", "cursor", "claude"] as const;
export const nativeRoots = [".agents/skills", ".claude/skills"];
const shipped: string = paths.join(repoRoot, "Distribution/src/skills");
const installModules = "Distribution/src/install";

function expectedPayload(marker: string): [string, string][] {
  const marked = "dough-update/SKILL.md";
  const digest = createHash("sha256")
    .update(
      `${readFileSync(paths.join(shipped, marked), "utf8")}\n<!-- open-dough-payload ${marker} -->\n`,
    )
    .digest("hex");
  return fixtureFiles(shipped).map(([path, bytes]) => [
    path,
    path === marked ? digest : bytes,
  ]);
}

export async function observeInstalled(
  target: string,
  source: string,
  release: { version: string; marker: string },
  baseline: string,
  unrelatedFiles: Record<string, string>,
) {
  const payload = expectedPayload(release.marker);
  for (const root of nativeRoots) {
    const installed = paths.join(target, root);
    const destination = paths.join(installed, "dough-update");
    expect(
      readFileSync(paths.join(destination, "VERSION"), "utf8"),
      `${root}/VERSION`,
    ).toBe(`${release.version}\n`);
    expect(
      readFileSync(paths.join(destination, "SOURCE"), "utf8"),
      `${root}/SOURCE`,
    ).toBe(`${realpathSync(source)}\n`);
    const actual = new Map(fixtureFiles(installed));
    expect(
      payload.filter(([path, digest]) => actual.get(path) !== digest),
      `${root} missing or changed payload bytes`,
    ).toEqual([]);
    for (const path of [
      "dough-execute-plan/scripts/ci-mailbox.mjs",
      "dough-story-wrap-up/scripts/trunk-closure.mjs",
    ]) {
      await import(pathToFileURL(paths.join(installed, path)).href);
    }
  }
  const status = execFileSync(
    process.execPath,
    [
      paths.join(repoRoot, installModules, "open-dough-register-hooks.mjs"),
      "status",
      target,
      repoRoot,
    ],
    { encoding: "utf8" },
  );
  expect(status.trim(), "host registration completeness").toBe("complete");
  for (const host of hosts)
    expect(readSettings(target, host).sentinel, host).toBe(
      `keep ${host} settings`,
    );

  // Expected enumeration comes from the shipped tree, not the installation inventory.
  const allFiles = fixtureFiles(target)
    .map(([path]) => path)
    .filter((path) => !path.startsWith(".git/"));
  expect(allFiles).toEqual(
    [
      ...Object.keys(unrelatedFiles),
      ...hosts.map(settingsRelativePath),
      ...nativeRoots.flatMap((root) => [
        ...payload.map(([path]) => paths.join(root, path)),
        paths.join(root, "dough-update/VERSION"),
        paths.join(root, "dough-update/SOURCE"),
      ]),
    ].sort(),
  );
  const maintainerOnly = [
    "release-version",
    "reconcile-retrospective-findings",
    "triage-retrospective-findings",
    "author-open-dough-skills",
    "rebalance-ci-shards",
  ];
  for (const name of maintainerOnly) {
    expect(
      existsSync(paths.join(repoRoot, ".agents/skills", name, "SKILL.md")),
      name,
    ).toBe(true);
    expect(existsSync(paths.join(shipped, name)), name).toBe(false);
  }
  for (const name of [
    "reconcile-retrospective-findings",
    "triage-retrospective-findings",
  ])
    expect(
      existsSync(paths.join(repoRoot, ".claude/skills", name, "SKILL.md")),
      name,
    ).toBe(true);
  const internalSkills = readdirSync(
    paths.join(repoRoot, ".agents/skills"),
  ).filter(
    (name) =>
      existsSync(paths.join(repoRoot, ".agents/skills", name, "SKILL.md")) &&
      !existsSync(paths.join(shipped, name)),
  );
  expect(internalSkills.length).toBeGreaterThan(0);
  for (const name of internalSkills)
    for (const root of [...nativeRoots, ".cursor/skills"])
      expect(
        existsSync(paths.join(target, root, name)),
        `${root}/${name}`,
      ).toBe(false);
  for (const root of nativeRoots)
    for (const path of [
      "dough-execute-plan/scripts/watch-ci.mjs",
      "dough-makeme/scripts/select-makeme.mjs",
      "dough-makeme/scripts/changed-makeme.mjs",
    ])
      expect(
        existsSync(paths.join(target, root, path)),
        `${root}/${path}`,
      ).toBe(false);
  expect(
    allFiles.filter((path) => paths.basename(path) === "finding-names.md"),
  ).toEqual([]);
  for (const path of [
    "AGENTS.md",
    "CLAUDE.md",
    "docs/maintainer/finding-names.md",
  ])
    expect(existsSync(paths.join(target, path)), path).toBe(false);
  for (const [path, bytes] of Object.entries(unrelatedFiles))
    expect(readFileSync(paths.join(target, path), "utf8"), path).toBe(bytes);
  expect(
    execFileSync("git", ["-C", target, "rev-parse", "HEAD"], {
      encoding: "utf8",
    }).trim(),
  ).toBe(baseline);
}
