// One ordered alignment of a removed and an added word stream, as the
// unmatched runs on each side between the equal words it keeps in order.

// Half-open index range into one side's word stream.
export type WordRun = {
  readonly start: number;
  readonly end: number;
};

// Common edge lengths of a clearly paired word (one word replacing one word);
// only the middle between them changed.
export type PairedEdges = {
  readonly prefix: number;
  readonly suffix: number;
};

// The corresponding unmatched runs between consecutive equal words (or a
// stream edge); either side may be empty, never both. `edges` is set only for
// a one-for-one word pair; other gaps change whole words.
export type WordGap = {
  readonly removed: WordRun;
  readonly added: WordRun;
  readonly edges?: PairedEdges;
};

// Dice of block word streams, with clear pairs counting their shared edge
// characters; below this, a rewrite stays line-level (~0.27 for
// `return cached;` → `throw new Error("stale");`).
const MIN_BLOCK_WORD_SIMILARITY = 0.5;

// A word is an identifier run, a whitespace run, or one other character.
const identifier = "[A-Za-z0-9_]+";
export const wordPattern = new RegExp(`${identifier}|\\s+|.`, "g");
const identifierWord = new RegExp(`^${identifier}$`);

export function isIdentifierWord(word: string) {
  return identifierWord.test(word);
}

// Common suffix, then common prefix of the rest, so the two never overlap and
// an inserted part settles before a repeated letter (`read|Big|Buffer`).
function pairedEdges(removed: string, added: string): PairedEdges {
  const shorter = Math.min(removed.length, added.length);
  let suffix = 0;
  while (
    suffix < shorter &&
    removed[removed.length - 1 - suffix] === added[added.length - 1 - suffix]
  ) {
    suffix++;
  }
  let prefix = 0;
  while (prefix < shorter - suffix && removed[prefix] === added[prefix]) {
    prefix++;
  }
  return { prefix, suffix };
}

// A gap of exactly one identifier word on each side carries its edges.
function withEdges(
  gap: WordGap,
  removed: readonly string[],
  added: readonly string[],
): WordGap {
  const removedWord = removed.at(gap.removed.start);
  const addedWord = added.at(gap.added.start);
  if (
    gap.removed.end - gap.removed.start !== 1 ||
    gap.added.end - gap.added.start !== 1 ||
    removedWord === undefined ||
    addedWord === undefined ||
    !isIdentifierWord(removedWord) ||
    !isIdentifierWord(addedWord)
  ) {
    return gap;
  }
  return { ...gap, edges: pairedEdges(removedWord, addedWord) };
}

// Each clear pair counts as a partial shared word: its shared edge share.
function pairedSimilarity(
  gaps: readonly WordGap[],
  removed: readonly string[],
  added: readonly string[],
) {
  return gaps.reduce((total, { edges, removed: r, added: a }) => {
    if (edges === undefined) return total;
    const length =
      (removed.at(r.start)?.length ?? 0) + (added.at(a.start)?.length ?? 0);
    return total + (2 * (edges.prefix + edges.suffix)) / length;
  }, 0);
}

function lcsAt(table: readonly (readonly number[])[], i: number, j: number) {
  return table.at(i)?.at(j) ?? 0;
}

// Longest common subsequence of word texts; equal words keep their order.
function lcsTable(a: readonly string[], b: readonly string[]) {
  const table: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array.from({ length: b.length + 1 }, () => 0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const row = table.at(i);
      if (row === undefined) continue;
      row[j] =
        a.at(i) === b.at(j)
          ? lcsAt(table, i + 1, j + 1) + 1
          : Math.max(lcsAt(table, i + 1, j), lcsAt(table, i, j + 1));
    }
  }
  return table;
}

function gapBetween(
  removedStart: number,
  removedEnd: number,
  addedStart: number,
  addedEnd: number,
): WordGap[] {
  if (removedStart === removedEnd && addedStart === addedEnd) return [];
  return [
    {
      removed: { start: removedStart, end: removedEnd },
      added: { start: addedStart, end: addedEnd },
    },
  ];
}

// Null when the streams are empty or too dissimilar to compare word by word.
export function wordAlignmentGaps(
  removed: readonly string[],
  added: readonly string[],
): readonly WordGap[] | null {
  const table = lcsTable(removed, added);
  const wordCount = removed.length + added.length;
  if (wordCount === 0) return null;
  const gaps: WordGap[] = [];
  let gapRemoved = 0;
  let gapAdded = 0;
  let i = 0;
  let j = 0;
  while (i < removed.length && j < added.length) {
    if (removed.at(i) === added.at(j)) {
      gaps.push(...gapBetween(gapRemoved, i, gapAdded, j));
      i++;
      j++;
      gapRemoved = i;
      gapAdded = j;
    } else if (lcsAt(table, i + 1, j) >= lcsAt(table, i, j + 1)) {
      i++;
    } else {
      j++;
    }
  }
  gaps.push(...gapBetween(gapRemoved, removed.length, gapAdded, added.length));
  const paired = gaps.map((gap) => withEdges(gap, removed, added));
  const shared = lcsAt(table, 0, 0) + pairedSimilarity(paired, removed, added);
  if ((2 * shared) / wordCount < MIN_BLOCK_WORD_SIMILARITY) return null;
  return paired;
}
