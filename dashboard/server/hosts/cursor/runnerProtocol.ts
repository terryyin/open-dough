// The Cursor runner's request and result shapes. The dashboard client and the
// runner process both use this module, so each field has one definition.
import { z } from "zod";
import { cursorHeldLabelSchema } from "../../../src/cursorHeldLabel.ts";
import { hostSessionSchema } from "../../../src/hostSession.ts";

export const cursorRunnerExecRequest = z.object({
  args: z.array(z.string()),
  cwd: z.string().optional(),
});

export const cursorRunnerExecResult = z.object({
  failed: z.boolean(),
  errorCode: z.string().optional(),
  stdout: z.string(),
  stderr: z.string(),
});

export type CursorRunnerExec = z.infer<typeof cursorRunnerExecResult>;

export const cursorRunnerKeepRequest = z.object({
  command: z.string().min(1),
  args: z.array(z.string()),
  cwd: z.string().min(1),
  cols: z.int().positive(),
  rows: z.int().positive(),
  sourceId: z.string().min(1),
  session: hostSessionSchema,
  // A chosen-model session's configuration scope, kept with the client as
  // CURSOR_CONFIG_DIR. Absent for Default sessions.
  configScope: z.string().min(1).optional(),
  // Absent when recovery resumes without typing. An empty string still types
  // a return through LaunchInstruction, as a typed continuation does.
  instruction: z.string().optional(),
  // A new session's opening instruction is already in args as the positional
  // initial prompt. The runner confirms it when the screen is ready and does
  // not type it. Resume continuations omit this.
  initialPrompt: z.boolean().optional(),
  // Recovery: type only on the idle composer, not a working paint that still
  // shows the follow-up line. Launch omits this and uses the broader ready.
  idleComposer: z.boolean().optional(),
  // Older dashboard and runner builds exchange this handoff flag.
  handoff: z.boolean().optional(),
});

export type CursorRunnerKeepRequest = z.infer<typeof cursorRunnerKeepRequest>;

// Keep settles with a held screen (for trust and recovery) or exit text.
// Held labels stay on /sessions; keep does not restate them.
export const cursorRunnerKeepResult = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("kept"),
    screen: z.string().optional(),
  }),
  z.object({ kind: z.literal("already-held") }),
  z.object({ kind: z.literal("exited"), text: z.string() }),
  z.object({ kind: z.literal("missing") }),
  z.object({ kind: z.literal("failed") }),
]);

export type CursorRunnerKeepResult = z.infer<typeof cursorRunnerKeepResult>;

export const cursorRunnerHangupRequest = z.object({
  session: hostSessionSchema,
});

// One read of the clients this runner holds. It starts nothing.
export const cursorRunnerSessionsResult = z.object({
  // The build this runner is running (./runnerBuild.ts). Older accepting
  // runners omit it; missing proof is readable and means stale for new
  // work, following the workspaceTrust/screen precedent below.
  buildId: z.string().min(1).optional(),
  // The helper this process executes to open a terminal. Older runners
  // omit it; a missing path means this runner cannot open another one.
  spawnHelper: z.string().min(1).optional(),
  sessions: z.array(
    z.object({
      session: hostSessionSchema,
      label: cursorHeldLabelSchema,
      // Older accepting runners may omit this observation. Missing evidence
      // keeps Start's existing timeout wording; the read starts nothing.
      workspaceTrust: z.boolean().optional(),
      // The held screen text, only for a screen labeled waiting, so the
      // dashboard's Cursor boundary can extract a proved question from it.
      // Older runners omit it; screens are never shipped for other labels.
      screen: z.string().optional(),
    }),
  ),
});

export type CursorRunnerSessionsResult = z.infer<
  typeof cursorRunnerSessionsResult
>;

// The admitted terminal session, carried on the attach query. The runner
// accepts it only when the session host is Cursor.
export const cursorRunnerAttachSession = z.object({
  sourceId: z.string().min(1),
  session: hostSessionSchema,
  markedDone: z.boolean(),
  folder: z.object({
    path: z.string().min(1),
    shown: z.string().min(1),
  }),
});
