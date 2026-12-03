// Pending production updates are always compared with the last successfully
// activated commit. Rejection and failed preparation/start leave that baseline
// intact; only a completed activation advances it.
import { qualifyPublishedRange } from "./productionQualification.mjs";
import {
  resolvePublishedMain,
  stageDeployment,
} from "./productionDeployment.mjs";

/**
 * @typedef {import("./productionDeployment.mjs").PublishedCommit} PublishedCommit
 * @typedef {(range: {baseline: PublishedCommit, selected: PublishedCommit, signal?: AbortSignal}) => Promise<{qualifies: boolean}>} QualifyRange
 */

/**
 * @param {{developmentRoot: string, baseline: PublishedCommit, inspectionsRoot?: string, deploymentsRoot?: string, env?: NodeJS.ProcessEnv}} options
 */
export function publishedUpdates(options) {
  const { developmentRoot, deploymentsRoot, env } = options;
  const updates = updateSelection(options.baseline, (range) =>
    qualifyPublishedRange({ ...options, ...range }),
  );

  /** @param {PublishedCommit | undefined} selected @param {string} url @param {unknown} error @param {AbortSignal} signal */
  function reportRetry(selected, url, error, signal) {
    signal.throwIfAborted();
    console.error(
      `Production update failed${selected ? ` for ${selected.commit}` : ""}: ${/** @type {Error} */ (error).message}\nKeeping ${updates.baseline.commit} at ${url}; retrying on a later check.`,
    );
  }

  return {
    get baseline() {
      return updates.baseline;
    },
    activated: updates.activated,
    reportRetry,
    /** @param {string} url @param {AbortSignal} signal */
    async prepare(url, signal) {
      let selected;
      try {
        // Pin this commit through build and startup even if main moves on.
        selected = await resolvePublishedMain(developmentRoot, env, signal);
        const decision = await updates.select(selected, signal);
        if (decision === "excluded") {
          console.log(
            `Skipping production update ${selected.commit}: every change since ${updates.baseline.commit} is excluded by its CI push policy.`,
          );
        }
        if (decision !== "candidate") return;
        console.log(`Preparing production dashboard ${selected.commit}.`);
        const candidate = await stageDeployment({
          developmentRoot,
          published: selected,
          deploymentsRoot,
          env,
          signal,
        });
        return { candidate, selected };
      } catch (error) {
        reportRetry(selected, url, error, signal);
      }
    },
  };
}

/**
 * Selection state over a published range qualification.
 * @param {PublishedCommit} initial @param {QualifyRange} qualify
 */
export function updateSelection(initial, qualify) {
  let baseline = initial;
  // Only a successfully inspected excluded range can be quiet on later checks.
  let excludedRange;
  return {
    get baseline() {
      return baseline;
    },
    /**
     * @param {PublishedCommit} selected
     * @param {AbortSignal} [signal]
     */
    async select(selected, signal) {
      if (selected.commit === baseline.commit) return "unchanged";
      const range = `${baseline.commit}..${selected.commit}`;
      if (range === excludedRange) return "already-excluded";
      const { qualifies } = await qualify({
        baseline,
        selected,
        ...(signal ? { signal } : {}),
      });
      if (qualifies) return "candidate";
      excludedRange = range;
      return "excluded";
    },
    // The serving owner reports this event only after preview startup succeeds.
    /** @param {PublishedCommit} selected */
    activated(selected) {
      baseline = selected;
    },
  };
}
