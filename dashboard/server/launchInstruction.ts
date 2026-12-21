// Enters one typed continuation into a kept client once its server-side
// screen is ready, or confirms an initial prompt that is already the
// client's argv. A screen inside a synchronized update is judged after
// that update finishes. A ready screen settles the launch wait even when no
// synchronized frame arrived, except that a pasted continuation settles it
// only once the client answered its submitted chip, or a later frame
// finished showing neither the chip nor the empty composer. A screen that
// is not ready still waits for a completed frame. The client exiting also
// settles the wait. A later screen can still accept the instruction.
import type { ScreenReadiness } from "./launchHosts.ts";
import { KeptClientScreen } from "./keptClientScreen.ts";
import { showsPasteChip } from "./launchInstructionDraft.ts";

export type LaunchInstructionInput = {
  readonly instruction: string;
  readonly ready: ScreenReadiness;
  readonly onEntered: () => Promise<void>;
  // The instruction is already the client's positional initial prompt.
  // A ready screen confirms it. Nothing is written into the client.
  readonly initialPrompt?: boolean;
};

export class LaunchInstruction {
  private screen: KeptClientScreen | undefined;
  private chain: Promise<void> = Promise.resolve();
  private entered = false;
  private pasted = false;
  private announced = false;
  private resolveFirst: () => void = () => {};
  readonly firstScreen: Promise<void>;

  constructor(
    private readonly launch: LaunchInstructionInput,
    size: { readonly cols: number; readonly rows: number },
    private readonly client: {
      readonly tracked: () => boolean;
      readonly writeInstruction: (data: string) => boolean;
    },
  ) {
    this.screen = new KeptClientScreen(size.cols, size.rows);
    this.firstScreen = new Promise<void>((resolve) => {
      this.resolveFirst = resolve;
    });
  }

  // Resolves once this output has been parsed and its readiness judged.
  // firstScreen can settle before the instruction is entered; later screens
  // may still accept it. Once entry and that wait have both settled, further
  // chunks are ignored. The headless screen stays until the client disposes it.
  write(output: string): Promise<void> {
    if (this.observationDone()) return Promise.resolve();
    const screen = this.screen;
    if (screen === undefined) return Promise.resolve();
    screen.write(output);
    this.chain = this.chain
      .then(() => this.evaluate(screen))
      .catch(() => {
        this.announce();
      });
    return this.chain;
  }

  resize(cols: number, rows: number): void {
    this.screen?.resize(cols, rows);
  }

  // The process exited. Settles the launch wait without treating hangup,
  // which has not exited yet, as that settlement.
  clientExited(): void {
    this.announce();
  }

  dispose(): void {
    const screen = this.screen;
    this.screen = undefined;
    screen?.dispose();
  }

  private observationDone(): boolean {
    // Entry plus wait settlement: paste confirmation announces after enter.
    return this.entered && this.announced;
  }

  private async evaluate(screen: KeptClientScreen): Promise<void> {
    await screen.settled();
    // A chunk queued before observation ended can still run; skip it.
    if (this.observationDone()) return;
    if (this.screen !== screen || !this.client.tracked()) {
      this.announce();
      return;
    }
    // Part of a paint is not the screen it paints: a working screen's
    // composer line can arrive before its working marker.
    if (screen.updating()) return;
    const ready = this.launch.ready(screen.text(), screen.cursorVisible());
    const pastedChip = showsPasteChip(screen.text());
    if (!this.entered && this.pasted) {
      // A paste chip is not the empty composer and has no synchronized frame.
      // Submit it before the empty-composer wait would return. The wait
      // settles on the client's answer to that submit, a later finished
      // frame, or a ready screen.
      if (pastedChip) {
        await this.submitPaste(screen);
        return;
      }
      // The client has not answered the paste while its screen still shows
      // the empty composer, as when output written before the paste arrives
      // late.
      if (ready) return;
      // Only a frame that itself finished showing neither the chip nor the
      // composer answers the paste. The screen now can be that paint still
      // arriving after a frame that showed the composer.
      const frame = screen.completedFrameScreen();
      if (
        frame === undefined ||
        showsPasteChip(frame.text) ||
        this.launch.ready(frame.text, frame.cursorVisible)
      ) {
        return;
      }
      screen.takeFrame();
      this.announce();
      return;
    }
    // The host's ready rule is enough to enter the instruction and settle
    // the wait. A screen that is not ready still waits until a frame has
    // finished before that wait settles.
    if (!screen.completedFrame() && !ready) return;
    screen.takeFrame();
    if (!this.entered && ready) {
      if (this.launch.initialPrompt === true) {
        this.entered = true;
        try {
          await this.launch.onEntered();
        } catch {
          // The prompt was already submitted. A failed save leaves the uncertain record.
        }
        this.announce();
        return;
      }
      const instruction = this.launch.instruction;
      // A typed continuation that is long or multiline stays an unsent paste
      // chip, and a return in that same burst folds into the paste. Submit
      // with a later Enter once the chip is on screen. A new session's
      // opening instruction is an initial prompt and never takes this path.
      if (instruction.includes("\n") || instruction.length > 800) {
        this.pasted = true;
        if (!this.client.writeInstruction(instruction)) {
          this.pasted = false;
          this.announce();
          return;
        }
        // The wait settles once the client answered the submitted chip, or a
        // later frame finished showing neither that chip nor the empty
        // composer, so the launch never returns before that answer.
        return;
      } else {
        this.entered = true;
        const typed = instruction.endsWith("\r")
          ? instruction
          : `${instruction}\r`;
        if (!this.client.writeInstruction(typed)) {
          this.entered = false;
          this.announce();
          return;
        }
        try {
          await this.launch.onEntered();
        } catch {
          // The instruction was entered. A failed save leaves the uncertain record.
        }
      }
    }
    this.announce();
  }

  private async submitPaste(screen: KeptClientScreen): Promise<void> {
    this.entered = true;
    screen.takeFrame();
    if (!this.client.writeInstruction("\r")) {
      this.entered = false;
      this.announce();
      return;
    }
    try {
      await this.launch.onEntered();
    } catch {
      // The instruction was entered. A failed save leaves the uncertain record.
    }
  }

  private announce(): void {
    if (this.announced) return;
    this.announced = true;
    this.resolveFirst();
  }
}
