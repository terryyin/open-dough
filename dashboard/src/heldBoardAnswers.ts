// Page-local only. Each in-flight read keeps its own base, even if another
// response arrives first. Ordinary readers still decode the complete result.
import {
  boardAnswerKey,
  boardBase,
  boardContent,
  boardContentId,
  publishedSessionChanges,
  unchangedBoardAnswer,
} from "./boardTransfer.ts";

type Held = { target: string; content: Record<string, unknown>; size: number };
const answers = new Map<string, Held>();
let heldSize = 0;

function forget(key: string) {
  heldSize -= answers.get(key)?.size ?? 0;
  answers.delete(key);
}

function remember(
  key: string,
  target: string,
  content: Record<string, unknown>,
) {
  forget(key);
  const size = JSON.stringify(content).length + key.length;
  const limit = 8 * 1024 * 1024;
  if (size > limit) return;
  for (const oldest of answers.keys()) {
    if (heldSize + size <= limit && answers.size < 128) break;
    forget(oldest);
  }
  answers.set(key, { target, content, size });
  heldSize += size;
}

function expanded(held: Held, target: string, body: unknown) {
  if (held.target === target) {
    const parsed = unchangedBoardAnswer.safeParse(body);
    if (!parsed.success || parsed.data.base !== held.target) return;
    const { revision, askedAt, unrecorded } = parsed.data;
    return { ...held.content, revision, askedAt, unrecorded };
  }

  const before = held.content.sessions;
  const parsed = publishedSessionChanges.safeParse(body);
  if (
    !Array.isArray(before) ||
    !parsed.success ||
    parsed.data.base !== held.target
  )
    return;
  const { revision, order, count } = parsed.data;
  const sessions: unknown[] = [];
  const used = new Set<number>();
  for (const part of order) {
    if (Array.isArray(part)) {
      const [start, length] = part;
      if (start + length > before.length) return;
      for (let at = start; at < start + length; at++) {
        if (used.has(at)) return;
        used.add(at);
        sessions.push(before[at]);
      }
    } else sessions.push(part);
  }
  return sessions.length === count ? { revision, sessions } : undefined;
}

export function boardRequest(query: string, signal: AbortSignal) {
  const key = boardAnswerKey(query);
  const held = answers.get(key);
  return {
    ...(held && { headers: { [boardBase]: held.target } }),
    receive(response: Response, wire: unknown) {
      let body = wire;
      const target = boardContentId.safeParse(
        response.headers.get(boardContent),
      );
      if (typeof body === "object" && body !== null && "base" in body) {
        body =
          held && target.success
            ? expanded(held, target.data, body)
            : undefined;
        if (!body) {
          forget(key);
          return undefined;
        }
      }
      return {
        body,
        // Readers call this only after checking shape, pin and path.
        accept() {
          if (
            signal.aborted ||
            !target.success ||
            typeof body !== "object" ||
            !body
          )
            return;
          const content: Record<string, unknown> = { ...body };
          delete content.askedAt;
          delete content.unrecorded;
          remember(key, target.data, content);
        },
      };
    },
  };
}
