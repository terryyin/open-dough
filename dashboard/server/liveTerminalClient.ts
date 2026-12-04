// One native terminal client and the sockets joined to it. Output is fanned
// out; input and resize from any socket reach the process. Keep leaves the
// process running when its last socket drops. The server-side screen drives
// launch input and replay. The registry decides which clients are still live.
import type { IPty } from "@lydell/node-pty";
import type { WebSocket } from "ws";
import type { HostSession } from "../src/hostSession.ts";
import type { ScreenReadiness } from "./launchHosts.ts";
import type { TerminalSession } from "./agentTerminals.ts";
import { ObservedTerminalScreen } from "./observedTerminalScreen.ts";
import { JoinedSockets } from "./joinedSockets.ts";
import { LaunchInstruction } from "./launchInstruction.ts";
import type { LiveTerminalClientOptions } from "./liveTerminalClientOptions.ts";
import { TerminalDiagnosticCapture } from "./terminalDiagnosticCapture.ts";

export type { LiveTerminalClientOptions } from "./liveTerminalClientOptions.ts";
export { diagnosticCaptureBudgetBytes } from "./terminalDiagnosticCapture.ts";

type LiveTerminalClientInput = LiveTerminalClientOptions & {
  readonly pty: IPty;
  // The registry's live set. Messages are ignored once the client is gone,
  // and hangup is a no-op the second time.
  readonly isTracked: () => boolean;
  readonly untrack: () => boolean;
};

export class LiveTerminalClient {
  readonly pty: IPty;
  readonly key: string;
  readonly keep: boolean;
  readonly session: HostSession;
  // Resolves when the first completed screen has been judged, or the client
  // has exited. Later screens can still accept the instruction. Already
  // resolved when this client has no launch instruction.
  readonly firstScreen: Promise<void>;
  // Resolves with captured output once the process exits while tracked.
  readonly processExit: Promise<string>;
  private readonly sockets: JoinedSockets;
  private readonly isTracked: () => boolean;
  private readonly untrack: () => boolean;
  private screen: ObservedTerminalScreen | undefined;
  private size: { cols: number; rows: number };
  private readonly launch: LaunchInstruction | undefined;
  private readonly diagnostic = new TerminalDiagnosticCapture();
  private resolveExit: (text: string) => void = () => {};

  constructor(input: LiveTerminalClientInput) {
    this.pty = input.pty;
    this.key = input.key;
    this.keep = input.keep;
    this.session = input.session;
    this.isTracked = input.isTracked;
    this.untrack = input.untrack;
    this.size = { cols: input.size.cols, rows: input.size.rows };
    this.sockets = new JoinedSockets({
      hostName: input.hostName,
      admitted: input.admitted,
      readiness: input.readiness,
      startupFailure: input.startupFailure,
      isTracked: () => this.isTracked(),
      writeInput: (data) => {
        this.pty.write(data);
      },
      resize: (cols, rows) => {
        this.resize(cols, rows);
      },
      onDropped: () => {
        if (!this.keep) this.hangup();
      },
    });
    if (input.keep || input.observeScreen === true) {
      this.screen = new ObservedTerminalScreen(input.size, () =>
        this.isTracked(),
      );
    }
    this.launch =
      input.launchInput === undefined
        ? undefined
        : new LaunchInstruction(input.launchInput, input.size, {
            tracked: () => this.isTracked(),
            writeInstruction: (data) => {
              try {
                this.pty.write(data);
                return true;
              } catch {
                return false;
              }
            },
          });
    this.firstScreen = this.launch?.firstScreen ?? Promise.resolve();
    this.processExit = new Promise((resolve) => {
      this.resolveExit = resolve;
    });
  }

  // Registers process output and exit. Call once, after the registry tracks
  // this client, so an exit can still find it.
  watch(): void {
    this.pty.onData((output) => {
      this.diagnostic.retain(output);
      this.screen?.write(output);
      void this.launch?.write(output);
      this.sockets.send(output);
    });
    // Exited on its own. A socket-only detach does not reach this for a
    // kept client, because that client stays tracked.
    this.pty.onExit(() => {
      this.launch?.clientExited();
      const text = this.diagnostic.snapshot();
      this.releaseScreen();
      if (!this.untrack()) {
        this.resolveExit(text);
        return;
      }
      this.sockets.closeAll();
      this.resolveExit(text);
    });
  }

  // Bytes currently held for startup-exit explanation. Zero after a
  // successful keep releases the capture.
  retainedDiagnosticBytes(): number {
    return this.diagnostic.byteLength();
  }

  // Drop the raw diagnostic string once keep has settled successfully so
  // later redraw traffic does not accumulate a lifetime buffer.
  releaseDiagnosticCapture(): void {
    this.diagnostic.release();
  }

  attach(ws: WebSocket, session: TerminalSession, joining: boolean): void {
    this.sockets.attach(
      ws,
      session,
      joining,
      joining ? this.screen?.replay() : undefined,
    );
    if (joining) {
      // Keep the native refresh request; the recorded replay also shows
      // clients that emit no output for this synchronous nudge.
      this.redraw();
    }
  }

  // The client's current screen, after its writes have settled.
  screenText(): Promise<string> {
    return this.screen?.text() ?? Promise.resolve("");
  }

  // Private callers wait on this client’s existing recorded output and lifetime.
  waitForScreen(ready: ScreenReadiness, signal: AbortSignal): Promise<boolean> {
    return this.screen?.waitForScreen(ready, signal) ?? Promise.resolve(false);
  }

  hasOpenSocket(): boolean {
    return this.sockets.hasOpen();
  }

  attachedSockets(): readonly WebSocket[] {
    return this.sockets.attached();
  }

  // SIGHUP. The registry uses this for a host that did not declare keep, and
  // for every client when the server shuts down.
  hangup(): void {
    this.releaseScreen();
    if (!this.untrack()) return;
    try {
      this.pty.kill("SIGHUP");
    } catch {
      // Already gone.
    }
  }

  private resize(cols: number, rows: number): void {
    try {
      this.screen?.resize(cols, rows);
      this.launch?.resize(cols, rows);
      this.pty.resize(cols, rows);
      this.size = { cols, rows };
    } catch {
      // The native descriptor can close before its exit callback arrives.
      this.lostDescriptor();
    }
  }

  // Moves one column away and back so the native client emits a fresh screen.
  // Both updates are synchronous: the process still receives SIGWINCH and
  // redraws, and a later real resize is not left one column wide.
  private redraw(): void {
    if (!this.isTracked()) return;
    const { cols, rows } = this.size;
    try {
      this.screen?.resize(cols + 1, rows);
      this.launch?.resize(cols + 1, rows);
      this.pty.resize(cols + 1, rows);
      this.screen?.resize(cols, rows);
      this.launch?.resize(cols, rows);
      this.pty.resize(cols, rows);
    } catch {
      this.lostDescriptor();
    }
  }

  private releaseScreen(): void {
    const screen = this.screen;
    this.screen = undefined;
    screen?.dispose();
    this.launch?.dispose();
  }

  private lostDescriptor(): void {
    this.hangup();
    this.sockets.closeAll();
  }
}
