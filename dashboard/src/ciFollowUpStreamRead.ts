import {
  ciFollowUpAnswerSchema,
  ciFollowUpsEvent,
  type CiFollowUpAnswer,
} from "./ciFollowUp.ts";

export type CiFollowUpStreamEvents = {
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
  stream.addEventListener(ciFollowUpsEvent, changed);
  return () => {
    stream.removeEventListener(ciFollowUpsEvent, changed);
  };
}
