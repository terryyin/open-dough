// How a story's execution publishes: on trunk, or on its own story branch.

import { z } from "zod";

export const executionModeSchema = z.enum(["trunk", "story-branch"]);

export type ExecutionMode = z.infer<typeof executionModeSchema>;
