// Which hosted launch a cloud session came from, as its launch record keeps it.
import { z } from "zod";

export const hostedLaunchSchema = z.object({
  // The accepted attempt's id. The submitted instruction carries it, and the
  // hosted session's published commits name it.
  id: z.uuid(),
  // Its story branch is gone from origin, so it is never read again
  // (`../server/mergedCloudBranches.ts`).
  settled: z.literal(true).optional(),
});
export type HostedLaunch = z.infer<typeof hostedLaunchSchema>;
