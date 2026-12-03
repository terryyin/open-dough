// One ordered alignment of a removed and an added word stream, as the
// unmatched runs on each side between the equal words it keeps in order.

// Half-open index range into one side's word stream.
export type WordRun = {
  readonly start: number;
  readonly end: number;
};

// The corresponding unmatched runs between consecutive equal words (or a
// stream edge); either side may be empty, never both.
export type WordGap = {
  readonly removed: WordRun;
  readonly added: WordRun;
};

// Dice of block word streams; below this, a rewrite stays line-level (~0.27 for
// `return cached;` → `throw new Error("stale");`).
const MIN_BLOCK_WORD_SIMILARITY = 0.5;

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
  const shared = lcsAt(table, 0, 0);
  if (wordCount === 0 || (2 * shared) / wordCount < MIN_BLOCK_WORD_SIMILARITY) {
    return null;
  }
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
  return gaps;
}
