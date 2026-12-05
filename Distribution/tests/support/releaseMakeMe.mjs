// @ts-check
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { HOSTS } from "../../src/install/open-dough-register-hooks-fragments.mjs";
import { ReleaseBuilder } from "./releaseTestData.mjs";
import { ReleaseListingBuilder } from "./releaseListingTestData.mjs";

const releaseVersion = "1.2.3";

/** A complete small release and the request for its two native roots. */
class InstallReleaseBuilder {
  unrelated = false;
  hookFragments = false;
  /** @type {string | undefined} */
  recordedVersion;
  withCurrentRoots() {
    return this.withRootsRecordedAt(releaseVersion);
  }

  /** Both roots hold the release's skills and records naming this version.
   * @param {string} version */
  withRootsRecordedAt(version) {
    this.recordedVersion = version;
    return this;
  }

  withUnrelatedClientFiles() {
    this.unrelated = true;
    return this;
  }

  withHostHookFragments() {
    this.hookFragments = true;
    return this;
  }

  /** @param {string} directory */
  in(directory) {
    return { please: () => this.materialize(directory) };
  }

  /** @param {string} directory */
  materialize(directory) {
    const release = join(directory, "release");
    const target = join(directory, "client project");
    const skills = join(release, "Distribution/src/skills");
    const version = releaseVersion;
    /** @type {Record<string, string | Buffer>} */
    const files = {
      "dough-guide/SKILL.md": "The published guide.\n",
      "dough-guide/references/notes.md": "Published reference.\n",
      "dough-update/SKILL.md": "The published updater.\n",
    };
    if (this.hookFragments) {
      for (const { fragments } of HOSTS)
        for (const { assetsDir, name } of fragments) {
          const path = `${assetsDir.replace("Distribution/src/skills/", "")}/${name}`;
          files[path] = readFileSync(
            new URL(`../../src/skills/${path}`, import.meta.url),
          );
        }
    }
    mkdirSync(target);
    if (this.unrelated) {
      const clientFiles = {
        ".agents/skills/unrelated/SKILL.md": "Keep this unrelated skill.\n",
        ".claude/skills/other-skill/SKILL.md": "Keep this Claude sentinel.\n",
        ".cursor/skills/other-cursor-skill/SKILL.md":
          "Keep this Cursor sentinel.\n",
        "keep this file.txt": "Keep this project file.\n",
      };
      for (const [path, bytes] of Object.entries(clientFiles)) {
        mkdirSync(dirname(join(target, path)), { recursive: true });
        writeFileSync(join(target, path), bytes);
      }
    }
    for (const [path, bytes] of Object.entries(files)) {
      mkdirSync(dirname(join(skills, path)), { recursive: true });
      writeFileSync(join(skills, path), bytes);
    }
    copyFileSync(
      new URL("../../../install.sh", import.meta.url),
      join(release, "install.sh"),
    );
    cpSync(
      new URL("../../src/install", import.meta.url),
      join(release, "Distribution/src/install"),
      { recursive: true },
    );
    writeFileSync(join(release, "VERSION"), `${version}\n`);
    writeFileSync(
      join(release, "CHANGELOG.md"),
      `## ${version} - 2026-01-01\n`,
    );
    const roots = [
      { platform: "codex", host: ".agents" },
      { platform: "claude", host: ".claude" },
    ].map(({ platform, host }) => {
      const root = join(target, host, "skills");
      const destination = join(root, "dough-update");
      if (this.recordedVersion) {
        cpSync(skills, root, { recursive: true });
        writeFileSync(join(destination, "SOURCE"), `${release}\n`);
        writeFileSync(
          join(destination, "VERSION"),
          `${this.recordedVersion}\n`,
        );
      }
      return { platform, root, destination };
    });
    /** @type {import("../../src/install/open-dough-installation.mjs").InstallRequest} */
    const request = {
      skills,
      roots,
      version,
      recordedSource: release,
      managedFiles: Object.keys(files),
      mode: "ordinary",
    };
    return { request, target, release };
  }
}

// Narrow entry for statically checked installer cases. The shared factory
// exposes this same getter to its other Node callers.
export const makeMe = {
  get aReleaseListing() {
    return new ReleaseListingBuilder();
  },
  get aRelease() {
    return new ReleaseBuilder();
  },
  get anInstallRelease() {
    return new InstallReleaseBuilder();
  },
};
