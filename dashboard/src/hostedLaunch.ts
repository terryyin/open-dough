// Which hosted launch a cloud session came from, as its launch record keeps it.
import { z } from "zod";

// Why its story branch stays on origin although its story is closed: it holds
// commits `trunk` lacks, or origin refused the deletion with `answer`.
const branchStaysSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("unmerged"),
    branch: z.string(),
    trunk: z.string(),
  }),
  z.object({
    kind: z.literal("refused"),
    branch: z.string(),
    answer: z.string(),
  }),
]);
export type BranchStays = z.infer<typeof branchStaysSchema>;

export const hostedLaunchSchema = z.object({
  // The accepted attempt's id. The submitted instruction carries it, and the
  // hosted session's published commits name it.
  id: z.uuid(),
  // Its story branch is gone from origin, so it is never read again
  // (`../server/mergedCloudBranches.ts`).
  settled: z.literal(true).optional(),
  // Replaced by each new judgement, and gone once the branch is.
  stays: branchStaysSchema.optional(),
});
export type HostedLaunch = z.infer<typeof hostedLaunchSchema>;
