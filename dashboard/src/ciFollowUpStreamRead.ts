import {
  ciFollowUpAnswerSchema,
  ciFollowUpsEvent,
  type CiFollowUpAnswer,
} from "./ciFollowUp.ts";

export type CiFollowUpStreamEvents = {
  readonly opened: () => void;
  readonly changed: (answer: CiFollowUpAnswer) => void;
};

function cardsFromFrame(data: unknown): CiFollowUpAnswer | undefined {
  if (typeof data !== "string") return undefined;
  try {
    return ciFollowUpAnswerSchema.safeParse(JSON.parse(data) as unknown).data;
  } catch {
    return undefined;
  }
}

export function listenForCiFollowUps(
  stream: EventSource,
  cards: CiFollowUpStreamEvents | undefined,
): (() => void) | undefined {
  if (cards === undefined) return undefined;
  const changed = (event: MessageEvent<unknown>) => {
    const answer = cardsFromFrame(event.data);
    if (answer !== undefined) cards.changed(answer);
  };
  stream.addEventListener("open", cards.opened);
  stream.addEventListener(ciFollowUpsEvent, changed);
  return () => {
    stream.removeEventListener("open", cards.opened);
    stream.removeEventListener(ciFollowUpsEvent, changed);
  };
}
