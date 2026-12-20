// Conditional transfer only after the ordinary read has succeeded. A token
// identifies the exact content of one question, independent of its trunk
// pin. For sessions retain just enough hashes to describe an ordered edit.
import { createHash } from "node:crypto";
import {
  boardAnswerKey,
  boardContent,
  type PublishedSessionChanges,
  type UnchangedBoardAnswer,
} from "../src/boardTransfer.ts";
import type { PublishedSessionRecord } from "../src/publishedSessionRecord.ts";
import type { Outcome } from "./readOutcome.ts";

type Answer = Extract<Outcome, { kind: "answered" }>["answer"];
type Positions = Map<string, number>;
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

function changedOrder(
  before: Positions,
  sessions: readonly PublishedSessionRecord[],
) {
  const order: PublishedSessionChanges["order"] = [];
  for (const record of sessions) {
    const at = before.get(digest(record));
    const last = order.at(-1);
    if (at === undefined) order.push(record);
    else if (Array.isArray(last) && last[0] + last[1] === at) last[1]++;
    else order.push([at, 1]);
  }
  return order;
}

export class BoardTransfers {
  private readonly listings = new Map<string, Positions>();

  private remember(key: string, sessions: readonly PublishedSessionRecord[]) {
    if (sessions.length > 8192) return;
    this.listings.delete(key);
    if (this.listings.size >= 8) {
      const oldest = this.listings.keys().next().value;
      if (oldest !== undefined) this.listings.delete(oldest);
    }
    this.listings.set(
      key,
      new Map(sessions.map((record, index) => [digest(record), index])),
    );
  }

  transfer(
    params: URLSearchParams,
    held: string | string[] | undefined,
    answer: Answer,
  ) {
    if (
      !("revision" in answer) ||
      !(
        "backlog" in answer ||
        "profiles" in answer ||
        "catalog" in answer ||
        "records" in answer ||
        "sessions" in answer ||
        ("text" in answer && params.has("path"))
      )
    )
      return { body: answer };

    const key = boardAnswerKey(params);
    const { revision, ...details } = answer;
    const { askedAt, unrecorded, ...content } = {
      askedAt: undefined,
      unrecorded: undefined,
      ...details,
    };
    const target = digest([key, content]);
    const headers = { [boardContent]: target };
    const base = typeof held === "string" ? held : undefined;
    if ("sessions" in answer) {
      const before = base && this.listings.get(`${key}:${base}`);
      this.remember(`${key}:${target}`, answer.sessions);
      if (base && before && base !== target) {
        const order = changedOrder(before, answer.sessions);
        const body: PublishedSessionChanges = {
          base,
          revision,
          order,
          count: answer.sessions.length,
        };
        return { headers, body };
      }
    }
    if (base !== target) return { headers, body: answer };
    const body: UnchangedBoardAnswer = { base, revision, askedAt, unrecorded };
    return { headers, body };
  }
}
