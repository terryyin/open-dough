// Emphasized character ranges for words that changed inside a story-review
// removed-then-added block, compared as one word stream (line breaks as spaces).

import type { DiffLine } from "./unifiedDiff.ts";
import { wordAlignmentGaps } from "./diffWordAlignment.ts";

export type EmphasizedRange = {
  readonly start: number;
  readonly end: number;
};

type FlatChar = {
  readonly lineIndex: number;
  readonly column: number;
};

type FlatToken = {
  readonly text: string;
  readonly chars: readonly (FlatChar | null)[];
};

const wordPattern = /[A-Za-z0-9_]+|\s+|./g;

// Skip comparison above this removed-plus-added count so large blocks stay fast.
const MAX_BLOCK_LINES_TO_COMPARE = 200;

function wordsIn(text: string) {
  return [...text.matchAll(wordPattern)].map((match) => {
    const start = match.index;
    return { text: match[0], start, end: start + match[0].length };
  });
}

// Join lines with one space (line break as whitespace); the join maps to no line.
function flattenLines(texts: readonly string[]) {
  let flat = "";
  const at: (FlatChar | null)[] = [];
  texts.forEach((text, lineIndex) => {
    if (lineIndex > 0) {
      flat += " ";
      at.push(null);
    }
    for (let column = 0; column < text.length; column++) {
      flat += text.charAt(column);
      at.push({ lineIndex, column });
    }
  });
  return { flat, at };
}

function tokensFor(texts: readonly string[]): FlatToken[] {
  const { flat, at } = flattenLines(texts);
  return wordsIn(flat).map((token) => ({
    text: token.text,
    chars: at.slice(token.start, token.end),
  }));
}

// Drop single-space glue beside an emphasized word (rewrap); keep longer
// whitespace runs and whitespace-only changes (re-indent).
function emphasisChars(tokens: readonly FlatToken[], changedAt: Set<number>) {
  const hasNonSpaceChange = [...changedAt].some((at) => {
    const token = tokens.at(at);
    return token !== undefined && !/^\s+$/.test(token.text);
  });
  const chars: FlatChar[] = [];
  for (const at of changedAt) {
    const token = tokens.at(at);
    if (token === undefined) continue;
    const before = tokens.at(at - 1);
    const after = tokens.at(at + 1);
    if (
      hasNonSpaceChange &&
      token.text === " " &&
      ((before !== undefined &&
        changedAt.has(at - 1) &&
        /^[A-Za-z0-9_]+$/.test(before.text)) ||
        (after !== undefined &&
          changedAt.has(at + 1) &&
          /^[A-Za-z0-9_]+$/.test(after.text)))
    )
      continue;
    for (const char of token.chars) {
      if (char !== null) chars.push(char);
    }
  }
  return chars;
}

function changedWordChars(
  removedTexts: readonly string[],
  addedTexts: readonly string[],
) {
  const removed = tokensFor(removedTexts);
  const added = tokensFor(addedTexts);
  const gaps = wordAlignmentGaps(
    removed.map((token) => token.text),
    added.map((token) => token.text),
  );
  const removedChanged = new Set<number>();
  const addedChanged = new Set<number>();
  for (const gap of gaps ?? []) {
    for (let at = gap.removed.start; at < gap.removed.end; at++) {
      removedChanged.add(at);
    }
    for (let at = gap.added.start; at < gap.added.end; at++) {
      addedChanged.add(at);
    }
  }
  return {
    removedChanged: emphasisChars(removed, removedChanged),
    addedChanged: emphasisChars(added, addedChanged),
  };
}

function rangesFromChars(
  chars: readonly FlatChar[],
  lineCount: number,
): EmphasizedRange[][] {
  const ranges = Array.from(
    { length: lineCount },
    () => [] as EmphasizedRange[],
  );
  for (const { lineIndex, column } of chars) {
    const lineRanges = ranges.at(lineIndex);
    if (lineRanges === undefined) continue;
    const last = lineRanges.at(-1);
    if (last !== undefined && last.end === column) {
      lineRanges[lineRanges.length - 1] = {
        start: last.start,
        end: column + 1,
      };
    } else {
      lineRanges.push({ start: column, end: column + 1 });
    }
  }
  return ranges;
}

function takeRun(
  lines: readonly DiffLine[],
  start: number,
  kind: DiffLine["kind"],
) {
  const indexes: number[] = [];
  let index = start;
  while (index < lines.length && lines.at(index)?.kind === kind) {
    indexes.push(index);
    index++;
  }
  return { indexes, next: index };
}

// Each hunk line's emphasized ranges (character offsets in `line.text`), keyed
// by that line's index in `lines`. Only mixed removed-then-added blocks contribute.
export function emphasizedRangesByLine(
  lines: readonly DiffLine[],
): ReadonlyMap<number, readonly EmphasizedRange[]> {
  const result = new Map<number, readonly EmphasizedRange[]>();
  let index = 0;
  while (index < lines.length) {
    const line = lines.at(index);
    if (line === undefined) break;
    if (line.kind === "unchanged") {
      index++;
      continue;
    }
    const removed = takeRun(lines, index, "removed");
    const added = takeRun(lines, removed.next, "added");
    index = added.indexes.length > 0 ? added.next : removed.next;
    if (removed.indexes.length === 0 && added.indexes.length === 0) {
      index++;
      continue;
    }
    if (removed.indexes.length === 0 || added.indexes.length === 0) continue;
    if (
      removed.indexes.length + added.indexes.length >
      MAX_BLOCK_LINES_TO_COMPARE
    ) {
      continue;
    }
    const { removedChanged, addedChanged } = changedWordChars(
      removed.indexes.map((at) => lines.at(at)?.text ?? ""),
      added.indexes.map((at) => lines.at(at)?.text ?? ""),
    );
    const removedRanges = rangesFromChars(
      removedChanged,
      removed.indexes.length,
    );
    const addedRanges = rangesFromChars(addedChanged, added.indexes.length);
    removed.indexes.forEach((at, lineIndex) => {
      const ranges = removedRanges.at(lineIndex) ?? [];
      if (ranges.length > 0) result.set(at, ranges);
    });
    added.indexes.forEach((at, lineIndex) => {
      const ranges = addedRanges.at(lineIndex) ?? [];
      if (ranges.length > 0) result.set(at, ranges);
    });
  }
  return result;
}
