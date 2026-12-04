// @ts-check
// One CI proof entry's unit of results (./ciProofEntryTestData.mjs): its
// first present part carries counts/time, or file and unplaced figures;
// other parts may be present without a breakdown, missing or ambiguous.
// Figures sum present parts, as the collector writes them.
import { figuresOf, summed } from "./ciProofFiguresTestData.mjs";
/** @typedef {import("../../../dashboard/src/ciProof.ts").CiProofEvidence} CiProofEvidence */
/** @typedef {import("../../../dashboard/src/ciProof.ts").CiProofFigures} CiProofFigures */
/** @typedef {import("../../../dashboard/src/ciProof.ts").CiProofFile} CiProofFile */
/** @typedef {import("../../../dashboard/src/ciProof.ts").CiProofPart} CiProofPart */
/** @typedef {{ passed: number, failed: number, other: number }} Counts */

/** Result counts and optional time; `untimed` defaults by whether duration is set.
 * @typedef {{
 *   passed?: number, failed?: number, other?: number,
 *   durationMs?: number | undefined, untimed?: number,
 * }} ResultFacts
 */

// One unit's results at an entry.
export class CiProofEvidenceBuilder {
  /** @type {CiProofEvidence["unit"]} */
  #unit = "case";
  /** @type {Counts} */
  #counts = { passed: 1, failed: 0, other: 0 };
  /** @type {number | undefined} */
  #durationMs;
  #untimed = 0;
  #of = 1;
  /** @type {number[]} */
  #missing = [];
  /** @type {number[]} */
  #ambiguous = [];
  /** @type {CiProofFile[]} */
  #files = [];
  /** @type {CiProofFigures | undefined} */
  #unassigned;
  // Parts after the declared ones, in order: present without a breakdown
  // (their figures) or never reported (null).
  /** @type {(CiProofFigures | null)[]} */
  #following = [];
  /** @type {Map<number, CiProofFigures>} */
  #present = new Map();
  // Includes an empty file list (present zero), not only non-empty withFile.
  #brokenDown = false;

  /**
   * Counted as test cases or test files.
   * @param {"case" | "file"} unit
   */
  inUnit(unit) {
    this.#unit = unit;
    return this;
  }

  /**
   * @param {number} passed
   * @param {number} [failed]
   * @param {number} [other]
   */
  counting(passed, failed = 0, other = 0) {
    this.#counts = { passed, failed, other };
    return this;
  }

  /**
   * Its first present part's summed test execution time; a measured zero
   * included.
   * @param {number} durationMs
   */
  timed(durationMs) {
    this.#durationMs = durationMs;
    return this;
  }

  /** @param {number} count */
  withUntimed(count) {
    this.#untimed = count;
    return this;
  }

  /**
   * Broken down by file into FILES, each counting nothing it does not
   * state, whose figures are then its counts and time.
   * @param {...(Pick<CiProofFile, "path"> & Partial<CiProofFile>)} files
   */
  brokenDown(...files) {
    this.#brokenDown = true;
    this.#files = files.map((file) => ({
      passed: 0,
      failed: 0,
      other: 0,
      ...file,
    }));
    return this;
  }

  /**
   * A test file of its breakdown, at PATH inside the entry.
   * @param {string} path
   * @param {ResultFacts} [facts]
   */
  withFile(path, facts = {}) {
    this.#brokenDown = true;
    this.#files.push({ path, ...figuresOf(facts) });
    return this;
  }

  /**
   * A test file at PATH whose figures sum its CASES, given in line order.
   * @param {string} path
   * @param {(ResultFacts & { line: number })[]} cases
   */
  withCasesIn(path, cases) {
    const shaped = cases.map(({ line, ...facts }) => ({
      line,
      ...figuresOf(facts),
    }));
    this.#brokenDown = true;
    this.#files.push({ path, ...figuresOf(summed(shaped)), cases: shaped });
    return this;
  }

  /**
   * Results its reports could not place in a file.
   * @param {ResultFacts} facts
   */
  withUnassigned(facts) {
    this.#brokenDown = true;
    this.#unassigned = figuresOf(facts);
    return this;
  }

  /**
   * One more present part, after the others, reported without a breakdown.
   * @param {ResultFacts} facts
   */
  withUnbrokenPart(facts) {
    this.#following.push(figuresOf(facts));
    return this;
  }

  /** One more part, after the others, never reported. */
  withMissingNextPart() {
    this.#following.push(null);
    return this;
  }

  /** OF parts; MISSING never reported, AMBIGUOUS more than once.
   * @param {number} of
   * @param {{ missing?: readonly number[], ambiguous?: readonly number[] }} [statuses]
   */
  inParts(of, { missing = [], ambiguous = [] } = {}) {
    this.#of = of;
    this.#missing = [...missing];
    this.#ambiguous = [...ambiguous];
    return this;
  }

  /**
   * Declared in a further part, PART, never reported.
   * @param {number} part
   */
  missingPart(part) {
    this.#of = Math.max(this.#of, part);
    this.#missing.push(part);
    return this;
  }

  /**
   * Counts and timing of one declared present part.
   * @param {number} part
   * @param {ResultFacts} facts
   */
  withPresentPart(part, facts) {
    this.#of = Math.max(this.#of, part);
    this.#present.set(part, figuresOf(facts));
    return this;
  }

  /** @returns {CiProofEvidence} */
  please() {
    const unassigned = this.#unassigned;
    const brokenDown = this.#brokenDown;
    const timing =
      this.#durationMs === undefined ? {} : { durationMs: this.#durationMs };
    /** @type {CiProofFigures} */
    let first = brokenDown
      ? summed([...this.#files, ...(unassigned ? [unassigned] : [])])
      : { ...this.#counts, ...timing };
    if (this.#untimed > 0)
      first = { ...first, untimed: (first.untimed ?? 0) + this.#untimed };
    /** @type {CiProofFigures} */
    const empty = {
      passed: 0,
      failed: 0,
      other: 0,
      ...(first.durationMs === undefined ? {} : { durationMs: 0 }),
      ...(brokenDown ? { untimed: 0 } : {}),
    };
    /** @type {CiProofPart[]} */
    const parts = [];
    /** @type {CiProofFigures[]} */
    const present = [];
    for (let part = 1; part <= this.#of; part += 1) {
      if (this.#missing.includes(part)) parts.push({ part, status: "missing" });
      else if (this.#ambiguous.includes(part))
        parts.push({ part, status: "ambiguous" });
      else {
        const figures =
          this.#present.get(part) ?? (present.length === 0 ? first : empty);
        present.push(figures);
        parts.push({
          part,
          status: "present",
          ...figures,
          ...(brokenDown ? { breakdown: /** @type {const} */ (true) } : {}),
        });
      }
    }
    for (const figures of this.#following) {
      const part = parts.length + 1;
      if (figures === null) parts.push({ part, status: "missing" });
      else {
        present.push(figures);
        parts.push({ part, status: "present", ...figures });
      }
    }
    const { untimed, ...totals } = summed(present);
    const anyUntimed = present.some((figures) => figures.untimed !== undefined);
    return {
      unit: this.#unit,
      ...totals,
      ...(anyUntimed ? { untimed } : {}),
      parts,
      ...(brokenDown
        ? {
            files: [...this.#files].sort((one, other) =>
              one.path < other.path ? -1 : 1,
            ),
          }
        : {}),
      ...(unassigned ? { unassigned } : {}),
    };
  }
}
