// Recover's continuation kept on a scripted PTY instead of a native Cursor
// client. A spec feeds Cursor's reads and inspects what Recover typed.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import type { TerminalAttachments } from "../../server/terminalAttachments.ts";
import { showsCursorComposer } from "../../server/hosts/cursor/idleScreen.ts";
import { cursorSessionId } from "./fakeCursor.ts";
import { syntheticPty } from "../../backend-tests/support/syntheticPty.ts";

export const continuationInstruction =
  "Continue the recorded Execution.\nWorktree: /tmp.";

export function keepRecoveredCursor(
  attachments: TerminalAttachments,
  name: string,
) {
  const written: string[] = [];
  const { pty, emit } = syntheticPty((input) => {
    written.push(input);
  });
  const kept = attachments.keep(
    makeMe.aHostSession
      .cursor({
        sessionId: cursorSessionId,
        continuation: { workspace: "/tmp" },
      })
      .named(name)
      .please(),
    pty,
    {
      instruction: continuationInstruction,
      ready: showsCursorComposer,
      onEntered: async () => {},
    },
  );
  return { kept, written, read: emit };
}
