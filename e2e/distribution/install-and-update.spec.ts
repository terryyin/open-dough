import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import paths from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import {
  expect,
  test as base,
} from "../../dashboard/test-support/support/pageTest.ts";
import { repoRoot } from "../../dashboard/test-support/support/repositoryRoot.ts";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { materializeLocalCheckout } from "../../Distribution/tests/support/repository-fixture.mjs";
import { settingsRelativePath } from "../../Distribution/tests/helpers/host-hook-settings.mjs";
import {
  hosts,
  nativeRoots,
  observeInstalled,
} from "./installed-payload-observation.ts";

const installModules: string = "Distribution/src/install";
const releaseSupport: string = paths.join(
  repoRoot,
  "Distribution/tests/support/release-source.mjs",
);
const older = {
  version: "0.1.2",
  taggedAt: "2026-06-01T00:00:00",
  marker: "first",
};
const newer = {
  version: "0.1.10",
  taggedAt: "2020-01-01T00:00:00",
  marker: "next",
};
const unrelatedFiles = {
  ".agents/skills/unrelated/SKILL.md": "Keep this unrelated skill.\n",
  ".claude/skills/other-skill/SKILL.md": "Keep this Claude sentinel.\n",
  ".cursor/skills/other-cursor-skill/SKILL.md": "Keep this Cursor sentinel.\n",
  "keep this file.txt": "Keep this project file.\n",
};

// Keep private repositories outside suite source directories, even on failure.
const test = base.extend<{ privateDirectory: string }>({
  // eslint-disable-next-line no-empty-pattern
  privateDirectory: async ({}, use) => {
    const directory: string = realpathSync(
      mkdtempSync(paths.join(tmpdir(), "complete-install-")),
    );
    try {
      await use(directory);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  },
});

type Journey = {
  directory: string;
  source: string;
  oldCheckout: string;
  target: string;
  baseline: string;
};

async function prepareJourney(directory: string): Promise<Journey> {
  const source: string = paths.join(directory, "release source");
  const oldCheckout: string = paths.join(directory, "old release");
  const target: string = paths.join(directory, "client\tproject with space");
  const { trunkSha: baseline } = await materializeLocalCheckout(
    undefined,
    makeMe.aRepository
      .withRevision("client baseline", {
        backlog: null,
        files: {
          ...unrelatedFiles,
          ...Object.fromEntries(
            hosts.map((host) => [
              settingsRelativePath(host),
              `${JSON.stringify(
                makeMe.hostHookSettings
                  .forHost(host)
                  .with({ sentinel: `keep ${host} settings` })
                  .please(),
              )}\n`,
            ]),
          ),
        },
      })
      .please(),
    { at: target },
  );
  execFileSync(process.execPath, [releaseSupport, source], {
    input: JSON.stringify({
      revisions: [
        { name: "older", release: older },
        { name: "newer", release: newer },
      ],
    }),
  });
  execFileSync(
    "git",
    [
      "-c",
      "advice.detachedHead=false",
      "clone",
      "--quiet",
      "--no-local",
      "--depth",
      "1",
      "--branch",
      `v${older.version}`,
      pathToFileURL(source).href,
      oldCheckout,
    ],
    { stdio: ["ignore", "pipe", "pipe"] },
  );
  expect(
    execFileSync("git", ["-C", oldCheckout, "rev-parse", "HEAD"], {
      encoding: "utf8",
    }),
  ).toBe(
    execFileSync(
      "git",
      ["-C", source, "rev-parse", `v${older.version}^{commit}`],
      { encoding: "utf8" },
    ),
  );
  return { directory, source, oldCheckout, target, baseline };
}

function installOlderRelease(journey: Journey): string {
  return execFileSync(
    "/bin/bash",
    [
      paths.join(journey.oldCheckout, "install.sh"),
      "--target",
      journey.target,
      "--source",
      journey.source,
      "--platform",
      "cursor",
    ],
    { cwd: journey.directory, encoding: "utf8" },
  );
}

function updateFromRecordedSource(journey: Journey): string {
  return execFileSync(
    "/bin/bash",
    [
      paths.join(repoRoot, installModules, "open-dough-release.sh"),
      "apply",
      "--target",
      journey.target,
      "--platform",
      "claude",
    ],
    { cwd: journey.directory, encoding: "utf8" },
  );
}

function readInstalledAttemptProof(target: string) {
  for (const root of nativeRoots)
    execFileSync("bash", [
      "-c",
      'source_dir="$1"; source "$2"; assert_installed_ci_proof "$3"',
      "installed proof",
      repoRoot,
      paths.join(
        repoRoot,
        "Distribution/tests/helpers/installed-ci-proof-fixture.bash",
      ),
      paths.join(target, root),
    ]);
}

test("the complete shipped release installs and updates both native layouts from its recorded source", async ({
  privateDirectory,
}) => {
  const journey =
    await test.step("Given two complete tagged releases, the inspected older tag and a client baseline", () =>
      prepareJourney(privateDirectory));
  const installed =
    await test.step("When I install the inspected older tag through Cursor", () =>
      installOlderRelease(journey));
  await test.step("Then both native layouts contain the complete older release", () =>
    observeInstalled(
      journey.target,
      journey.source,
      older,
      journey.baseline,
      unrelatedFiles,
    ));
  await test.step("And both host registrations are reported", () => {
    expect(installed).toContain(
      "hooks: registered Open Dough entries in .cursor/hooks.json.",
    );
    expect(installed).toContain(
      "hooks: registered Open Dough entries in .claude/settings.json.",
    );
  });
  const updated =
    await test.step("When I apply the current release through Claude without supplying a URL", () =>
      updateFromRecordedSource(journey));
  await test.step("Then the update reports the recorded source and newer version", () => {
    expect(updated).toContain(`Source: ${realpathSync(journey.source)}`);
    expect(updated).toContain(`to ${newer.version}.`);
  });
  await test.step("And both layouts contain the complete newer release", () =>
    observeInstalled(
      journey.target,
      journey.source,
      newer,
      journey.baseline,
      unrelatedFiles,
    ));
  await test.step("And each installed layout reads the custom-attempt CI proof", () => {
    readInstalledAttemptProof(journey.target);
  });
});
