// Observe the next page launch acceptance without following its outcome.
// Call before the action; held/intermediate checks decide when to settle it.
import type { Page } from "@playwright/test";
import {
  agentAcceptEndpoint,
  type AttemptObservation,
} from "../src/agentLaunch.ts";

export async function nextAcceptedAttemptId(
  page: Page,
  endpoint = agentAcceptEndpoint,
): Promise<string> {
  return (await nextAcceptedAttempt(page, endpoint)).id;
}

export async function nextAcceptedAttempt(
  page: Page,
  endpoint = agentAcceptEndpoint,
): Promise<AttemptObservation> {
  const response = await page.waitForResponse(
    (response) =>
      response.url().endsWith(endpoint) &&
      response.request().method() === "POST",
  );
  const accepted = (await response.json()) as { attempt: AttemptObservation };
  return accepted.attempt;
}
