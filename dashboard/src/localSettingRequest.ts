// One request from this page to a machine-local JSON setting endpoint
// (`../server/localJsonEndpoints.ts`): a read without a body, or a change
// posting `body` as JSON, ended early when `signal` aborts. A refusal or
// failure rejects with the endpoint's own message, or `failure` when it gives
// none; the caller checks the answer.
import { refusalMessage } from "./refusalMessage.ts";

export async function localSettingRequest(
  endpoint: string,
  body: object | undefined,
  failure: string,
  signal: AbortSignal | null = null,
): Promise<unknown> {
  const response = await fetchLocalSetting(endpoint, body, signal);
  return localSettingAnswer(response, failure);
}

// Readers that validate an answer held on the page also need its HTTP status
// and entity tag before parsing the JSON.
export function fetchLocalSetting(
  endpoint: string,
  body: object | undefined,
  signal: AbortSignal | null = null,
  etag?: string,
) {
  const ending = signal === null ? {} : { signal };
  return fetch(
    endpoint,
    body === undefined
      ? { ...ending, ...(etag && { headers: { "If-None-Match": etag } }) }
      : {
          ...ending,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
}

export async function localSettingAnswer(response: Response, failure: string) {
  const answer: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(refusalMessage(answer, failure));
  return answer;
}
