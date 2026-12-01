import type { IncomingMessage } from "node:http";
import {
  automaticStartEndpoint,
  automaticStartSaveEndpoint,
  automaticStartSettingSchema,
  type AutomaticStartSetting,
} from "../src/automaticStartSetting.ts";
import {
  AutomaticStartSettingProblem,
  readAutomaticStartSetting,
  saveAutomaticStartSetting,
} from "./automaticStartSetting.ts";
import { RefusedRequest } from "./localOrigin.ts";
import { jsonBody } from "./jsonRequestBody.ts";
import { localJsonEndpoints } from "./localJsonEndpoints.ts";

async function answer(
  req: IncomingMessage,
  pathname: string,
  signal: AbortSignal,
): Promise<AutomaticStartSetting> {
  if (pathname === automaticStartEndpoint) {
    if (req.method !== "GET")
      throw new RefusedRequest(405, "Only GET is accepted.");
    return readAutomaticStartSetting();
  }
  if (req.method !== "POST")
    throw new RefusedRequest(405, "Only POST is accepted.");
  const setting = automaticStartSettingSchema.safeParse(
    await jsonBody(req, signal),
  );
  if (!setting.success)
    throw new RefusedRequest(400, "The automatic start request is malformed.");
  signal.throwIfAborted();
  saveAutomaticStartSetting(setting.data);
  return setting.data;
}

export const installAutomaticStartSettingMiddleware = localJsonEndpoints(
  [automaticStartEndpoint, automaticStartSaveEndpoint],
  answer,
  (error) => ({
    status: 503,
    body: {
      error:
        error instanceof AutomaticStartSettingProblem
          ? error.message
          : "The automatic start setting could not be updated. Retry the operation.",
    },
  }),
);
