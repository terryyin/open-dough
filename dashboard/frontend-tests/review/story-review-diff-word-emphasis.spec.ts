// Which words a changed review-diff block emphasizes, read as ranges from the
// emphasis rule over each parsed hunk: one word stream per removed-then-added
// block, nothing for pure additions, low-similarity rewrites or large blocks.

import { expect, test } from "vitest";
import { emphasizedRangesByLine } from "../../src/diffWordEmphasis.ts";
import { parsedUnifiedDiff } from "../../src/unifiedDiff.ts";
import {
  ambiguousPairing,
  embeddedChange,
  insertedMiddle,
  largeWithSmall,
  limit,
  oneWordLine,
  pureAddition,
  removedMiddle,
  reindent,
  rewrap,
  rewrite,
  splitCall,
} from "./wordEmphasisCases.ts";

const markers = { added: "+", removed: "-", unchanged: " " } as const;

// Each hunk's emphasized text, keyed by the line as Git printed it.
function emphasizedWordsByHunk(printed: string) {
  return parsedUnifiedDiff(printed).hunks.map(({ lines }) => {
    const ranges = emphasizedRangesByLine(lines);
    return Object.fromEntries(
      lines.flatMap((line, at) => {
        const lineRanges = ranges.get(at);
        return lineRanges === undefined
          ? []
          : [
              [
                `${markers[line.kind]}${line.text}`,
                lineRanges.map(({ start, end }) => line.text.slice(start, end)),
              ],
            ];
      }),
    );
  });
}

test.each([
  {
    name: "a one-word change emphasizes only its changed characters",
    printed: limit.printed,
    hunks: [{ "-const limit = 20;": ["0"], "+const limit = 25;": ["5"] }],
  },
  {
    name: "a line that is one paired word emphasizes its changed character",
    printed: oneWordLine,
    hunks: [{ "-limit1": ["1"], "+limit2": ["2"] }],
  },
  {
    name: "a paired word emphasizes its changed middle on both sides",
    printed: embeddedChange,
    hunks: [
      {
        "-if (featureOldFlag) run();": ["Old"],
        "+if (featureNewFlag) run();": ["New"],
      },
    ],
  },
  {
    name: "an inserted middle is emphasized only on the added side",
    printed: insertedMiddle,
    hunks: [{ "+return readBigBuffer();": ["Big"] }],
  },
  {
    name: "a removed middle is emphasized only on the removed side",
    printed: removedMiddle,
    hunks: [{ "-return readBigBuffer();": ["Big"] }],
  },
  {
    name: "one word replaced by several emphasizes whole words",
    printed: ambiguousPairing,
    hunks: [
      {
        "-call(fooBar);": ["fooBar"],
        "+call(fooBaz.quxBar);": ["fooBaz.quxBar"],
      },
    ],
  },
  {
    name: "a three-line rewrap gaining a word emphasizes only that word",
    printed: rewrap,
    hunks: [{ "+alpha bravo WORD charlie delta": ["WORD"] }],
  },
  {
    name: "splitting a call emphasizes the added comma, indent and argument",
    printed: splitCall,
    hunks: [{ "+run(a, b,": [","], "+  c);": ["  c"] }],
  },
  {
    name: "a re-indent emphasizes the changed whitespace on both lines",
    printed: reindent,
    hunks: [{ "-  run();": ["  "], "+    run();": ["    "] }],
  },
  {
    name: "a pure addition emphasizes nothing",
    printed: pureAddition,
    hunks: [{}],
  },
  {
    name: "a low-similarity rewrite emphasizes nothing",
    printed: rewrite,
    hunks: [{}],
  },
  {
    name: "a several-hundred-line block emphasizes nothing while a small block is emphasized",
    printed: largeWithSmall,
    hunks: [{}, { "-const limit = 20;": ["0"], "+const limit = 25;": ["5"] }],
  },
])("$name", ({ printed, hunks }) => {
  expect(emphasizedWordsByHunk(printed)).toEqual(hunks);
});
