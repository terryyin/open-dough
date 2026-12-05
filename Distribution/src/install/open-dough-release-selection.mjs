// @ts-check

/** @typedef {{ ref: string, object: string }} TagRef */
/** @typedef {{ version: string, object: string, peeled: boolean }} ReleaseRef */
/** @typedef {"older" | "newer" | "equal"} VersionOrder */
/**
 * @typedef {{ outcome: "selected", tag: string, commit: string, version: string, previous: string }
 * | { outcome: "refused", message: string }} ReleaseSelection
 */

/**
 * Order numeric release versions without a machine-integer limit.
 * @param {string} first
 * @param {string} second
 * @returns {VersionOrder}
 */
export function compareVersions(first, second) {
  const left = first.split(".").map(BigInt);
  const right = second.split(".").map(BigInt);
  for (const [index, component] of left.entries()) {
    const other = right[index];
    if (other === undefined)
      throw new Error(`Malformed release version: ${second}`);
    if (component < other) return "older";
    if (component > other) return "newer";
  }
  return "equal";
}

/** @param {string} listing @returns {TagRef[]} */
export function parseTagListing(listing) {
  return listing.split("\n").flatMap((line) => {
    const [object, ref] = line.split("\t");
    return object && ref ? [{ object, ref }] : [];
  });
}

/**
 * One commit per numeric release tag, preferring the peeled ref.
 * @param {readonly TagRef[]} listing
 * @returns {ReleaseRef[]}
 */
export function releaseCommits(listing) {
  /** @type {Map<string, ReleaseRef>} */
  const releases = new Map();
  for (const { ref, object } of listing) {
    const match = /^refs\/tags\/v(\d+\.\d+\.\d+)(\^\{\})?$/.exec(ref);
    const version = match?.[1];
    if (!version) continue;
    const peeled = Boolean(match?.[2]);
    if (!releases.has(version) || peeled)
      releases.set(version, { version, object, peeled });
  }
  return [...releases.values()];
}

/**
 * Choose the highest numeric release and the highest strictly older release.
 * An annotated tag's peeled ref names its commit, not the tag object.
 * @param {readonly TagRef[]} listing
 * @param {string} source
 * @returns {ReleaseSelection}
 */
export function selectRelease(listing, source) {
  const ordered = releaseCommits(listing).sort((first, second) => {
    const order = compareVersions(first.version, second.version);
    return order === "older" ? 1 : order === "newer" ? -1 : 0;
  });
  const latest = ordered[0];
  if (!latest)
    return {
      outcome: "refused",
      message: `No numeric release tags in ${source}`,
    };
  return {
    outcome: "selected",
    tag: `v${latest.version}`,
    commit: latest.object,
    version: latest.version,
    previous:
      ordered.find(
        ({ version }) => compareVersions(version, latest.version) === "older",
      )?.version ?? "",
  };
}
