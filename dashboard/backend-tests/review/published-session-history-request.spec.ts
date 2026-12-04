// The page's session history query, as its browser reader builds it
// (../../src/sessionHistoryReadSource.ts), parses at the authenticated read
// boundary (../../server/requestedRead.ts) into the same page: a first page
// that names nothing, and a later page on its pin after its continuation.
import { expect, test } from "vitest";
import { parseRequestedRead } from "../../server/requestedRead.ts";
import { sessionHistoryQuery } from "../../src/sessionHistoryReadSource.ts";

const source = { id: "open-dough" };
const pin = "c".repeat(40);
const continuation = "d".repeat(40);

test("the reader's first page query parses as a first history page", () => {
  expect(parseRequestedRead(sessionHistoryQuery(source, undefined))).toEqual({
    kind: "published-session-history",
  });
});

test("the reader's later page query parses as that page's pin and continuation", () => {
  const page = { revision: pin, after: continuation };
  expect(parseRequestedRead(sessionHistoryQuery(source, page))).toEqual({
    kind: "published-session-history",
    page,
  });
});
