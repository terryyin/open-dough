// @ts-check
// The composed machine's current record document and replacement boundary.

/** @typedef {import("../../../dashboard/server/launchPreAcceptance.ts").LaunchMachine} LaunchMachine */
/** @typedef {LaunchMachine["attempts"]["replaceRecords"]} ReplaceRecords */
/** @typedef {Parameters<Parameters<ReplaceRecords>[0]>[0]} StoredRecords */
/** @typedef {import("../../../dashboard/src/launchRecord.ts").LaunchRecord} LaunchRecord */

/**
 * @param {Record<string, readonly LaunchRecord[]>} initial
 * @param {{ text: string }} [raw]
 */
export function launchMachineRecordDocument(initial, raw) {
  const document = raw;
  /** @type {Readonly<Record<string, readonly StoredRecords[string][number][]>>} */
  let stored = initial;
  const read = () => {
    if (document === undefined) return stored;
    try {
      const parsed = /** @type {StoredRecords | null} */ (
        JSON.parse(document.text)
      );
      return parsed ?? undefined;
    } catch {
      return undefined;
    }
  };
  /** @type {LaunchMachine["readableRecordsByProject"]} */
  const readable = async () => {
    const current = read();
    return current === undefined
      ? undefined
      : new Map(
          Object.entries(current).map(([id, entries]) => [
            id,
            entries.filter((entry) => "session" in entry),
          ]),
        );
  };
  let replacing = Promise.resolve();
  /** @type {ReplaceRecords} */
  const replaceRecords = (change) => {
    const replacement = replacing.then(async () => {
      const current = /** @type {StoredRecords} */ (
        structuredClone(read() ?? {})
      );
      const next = await change(current);
      // The callback may leave the document as it was.
      if (typeof next === "symbol") return;
      if (document === undefined) stored = next;
      else document.text = JSON.stringify(next);
    });
    replacing = replacement.catch(() => undefined);
    return replacement;
  };
  return { readable, replaceRecords };
}
