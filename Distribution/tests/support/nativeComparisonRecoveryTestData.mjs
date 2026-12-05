// @ts-check
// Retained comparison records and a tiny committed history holding their bytes.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { RepositoryBuilder } from "./repositoryTestData.mjs";
import {
  git,
  revParse,
} from "../../src/skills/dough-execute-plan/scripts/publication-git.mjs";

/** @param {string} kind @param {string} path @param {string | Buffer} bytes */
const inputRow = (kind, path, bytes) =>
  `${kind}: ${createHash("sha256").update(bytes).digest("hex")} ${path}\n`;

export class NativeComparisonRecoveryHistoryBuilder {
  #case = "tiny";
  #binary = Buffer.from("task input\n");
  #original = "echo original assessment\n";
  #refreshed = "echo refreshed assessment\n";

  /** @param {string} name */
  forCase(name) {
    this.#case = name;
    return this;
  }

  /** @param {Buffer} bytes */
  withByteSensitiveInput(bytes) {
    this.#binary = Buffer.from(bytes);
    return this;
  }

  /** @param {string} original @param {string} refreshed */
  withAssessments(original, refreshed) {
    this.#original = original;
    this.#refreshed = refreshed;
    return this;
  }

  /** @param {import("node:test").TestContext} t */
  async please(t) {
    const currentCase = `Distribution/evaluation/cases/guidance-checks/${this.#case}`;
    const earlierCase = `Distribution/evaluation/cases/comparison/${this.#case}`;
    const harness = "Distribution/evaluation/src/runner.bash";
    const runner = "echo supervised\n";
    const history = new RepositoryBuilder()
      .withRevision("payload", {
        backlog: null,
        files: { "payload.txt": "baseline payload\n" },
        tags: ["v-fixture"],
      })
      .withRevision("original", {
        files: {
          [`${currentCase}/byte-sensitive-input`]: this.#binary,
          [`${currentCase}/assess.bash`]: this.#original,
          [harness]: runner,
        },
      })
      .please();
    const { materializeLocalCheckout } =
      await import("./repository-fixture.mjs");
    const fixture = await materializeLocalCheckout(t, history, {
      gitTemplates: false,
    });
    const repo = fixture.integration;
    const { payload, original } = fixture.revisions;
    const baselineTree = await revParse(repo, `${payload}^{tree}`);
    const candidateTree = await revParse(repo, `${original}^{tree}`);
    /** @param {string} basis @param {string} path @param {string} assessment */
    const record = (basis, path, assessment) =>
      [
        `comparison: ${this.#case}\n`,
        `case-basis-revision: ${basis}\n`,
        `baseline-payload: ${payload} tree=${baselineTree} requested=v-fixture\n`,
        `candidate-payload: ${original} tree=${candidateTree} requested=${original}\n`,
        "baseline-host: codex-cli retained-fixture\n",
        "candidate-host: codex-cli retained-fixture\n",
        `baseline-project-basis: main=${original}\n`,
        inputRow(
          "case-input-hash",
          `${path}/byte-sensitive-input`,
          this.#binary,
        ),
        inputRow("case-input-hash", `${path}/assess.bash`, assessment),
        inputRow("input-hash", harness, runner),
        "verdict: preserved\n",
      ].join("");
    /** @param {string} message */
    const commit = async (message) => {
      await git(repo, "add", "--all");
      await git(repo, "commit", "--quiet", "-m", message);
      return revParse(repo, "HEAD");
    };
    const kept = join(repo, currentCase, "comparisons");
    mkdirSync(kept, { recursive: true });
    const firstBytes = record(original, currentCase, this.#original);
    writeFileSync(join(kept, "first.txt"), firstBytes);
    const firstKeptAt = await commit("Keep the original comparison record");
    writeFileSync(join(repo, currentCase, "assess.bash"), this.#refreshed);
    const refreshed = await commit("Refresh the case assessment");
    const refreshedBytes = record(refreshed, currentCase, this.#refreshed);
    writeFileSync(join(kept, "refreshed.txt"), refreshedBytes);
    const refreshedKeptAt = await commit(
      "Keep the refreshed comparison record",
    );
    mkdirSync(dirname(join(repo, earlierCase)), { recursive: true });
    await git(repo, "mv", currentCase, earlierCase);
    await commit("Rename the case collection");
    // Keep this newly introduced record separately from the move of the
    // existing records, so Git's own rename provenance is unambiguous.
    const historicalBytes = record(refreshed, earlierCase, this.#refreshed);
    writeFileSync(
      join(repo, earlierCase, "comparisons/historical.txt"),
      historicalBytes,
    );
    const historicalBasis = await commit(
      "Keep a record of the historical case path",
    );
    await git(repo, "mv", "Distribution", "Moved");
    await commit("Move the retained harness");
    return {
      repo,
      root: fixture.fixture,
      payload,
      original,
      refreshed,
      keptAt: { original: firstKeptAt, refreshed: refreshedKeptAt },
      historicalBasis,
      currentCase,
      earlierCase,
      records: join(
        repo,
        earlierCase.replace("Distribution/", "Moved/"),
        "comparisons",
      ),
      firstBytes,
    };
  }
}
