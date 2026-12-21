// What one answer to the page's overview read, as the boundary sent it,
// carries: the whole overview, the overview's changes since the base the page
// held (`../../src/machineSessionsChanges.ts`), or the word that the held
// revision still stands (`../../src/machineSessionsRevision.ts`). Observers of
// the page's reads ask it for the facts they wait on, whichever form came.

import type { Page, Response } from "@playwright/test";
import {
  agentLaunchEndpoint,
  type MachineAnswer,
} from "../../src/agentLaunch.ts";
import { machineSessionsChangesSchema } from "../../src/machineSessionsChanges.ts";
import {
  machineSessionsReadSchema,
  sessionsAudienceParameter,
} from "../../src/machineSessionsRevision.ts";

// The overview fields an answer carries, with the records it lists: every
// record of a whole overview, or each record the changes add or change. An
// unchanged answer, or a body that is no overview answer, carries none.
export type OverviewAnswerFacts = Partial<MachineAnswer>;

export function overviewAnswerFacts(json: unknown): OverviewAnswerFacts {
  const changes = machineSessionsChangesSchema.safeParse(json);
  if (changes.success)
    return {
      ...changes.data.fields,
      records: Object.values(changes.data.records),
    } as OverviewAnswerFacts;
  const read = machineSessionsReadSchema.safeParse(json);
  if (!read.success || "unchanged" in read.data) return {};
  return json as OverviewAnswerFacts;
}

// The facts `response` carries, or none when its body never arrived, as for a
// read the page navigated away from.
export async function overviewResponseFacts(
  response: Response,
): Promise<OverviewAnswerFacts> {
  return overviewAnswerFacts(await response.json().catch(() => undefined));
}

export const isOverviewRead = (url: URL) =>
  url.pathname === agentLaunchEndpoint &&
  !url.searchParams.has(sessionsAudienceParameter);

// Watches the page's overview reads; the answer names every session their
// answers have listed so far.
export function watchListedSessions(page: Page) {
  const answers: Promise<OverviewAnswerFacts>[] = [];
  page.on("response", (response) => {
    if (
      response.request().method() === "GET" &&
      isOverviewRead(new URL(response.url()))
    )
      answers.push(overviewResponseFacts(response));
  });
  return async () => {
    const listed = (await Promise.all(answers)).flatMap(
      ({ records = [] }) => records,
    );
    return [...new Set(listed.map(({ session }) => session.sessionId))];
  };
}
