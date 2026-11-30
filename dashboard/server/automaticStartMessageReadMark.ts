// Admission of a read mark on a saved held automatic start message
// (`../src/automaticStartMessage.ts`), posted same-origin to the launch
// boundary (`./agentLaunchAdmission.ts`).
import type { IncomingMessage } from "node:http";
import { automaticStartMessageReadSchema } from "../src/automaticStartMessage.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { RefusedRequest } from "./localOrigin.ts";

export type AdmittedAutomaticStartMessageRead = {
  readonly kind: "automatic-start-message-read";
  readonly id: string;
};

export async function automaticStartMessageReadRequest(
  req: IncomingMessage,
): Promise<AdmittedAutomaticStartMessageRead> {
  const parsed = automaticStartMessageReadSchema.safeParse(await jsonBody(req));
  if (!parsed.success)
    throw new RefusedRequest(400, "The read mark is malformed.");
  return { kind: "automatic-start-message-read", id: parsed.data.id };
}
