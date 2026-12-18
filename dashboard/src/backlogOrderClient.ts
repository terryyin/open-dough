import { postJson, refusal } from "./agentLaunchClient.ts";
import {
  backlogOrderEndpoint,
  backlogOrderResultSchema,
  type BacklogOrderRequest,
  type BacklogOrderResult,
} from "./backlogOrder.ts";

export async function publishBacklogOrder(
  request: BacklogOrderRequest,
): Promise<BacklogOrderResult> {
  const response = await postJson(backlogOrderEndpoint, request);
  const body: unknown = await response.json();
  if (response.ok) return backlogOrderResultSchema.parse(body);
  const refused = refusal.safeParse(body);
  if (response.status >= 400 && response.status < 500 && refused.success) {
    return { status: "failed", message: refused.data.error };
  }
  // Only a trusted success response can confirm a write.
  const result = backlogOrderResultSchema.safeParse(body);
  if (result.success && result.data.status === "uncertain") return result.data;
  return {
    status: "uncertain",
    message: `Could not confirm Save. The server answered HTTP ${response.status}.`,
  };
}
