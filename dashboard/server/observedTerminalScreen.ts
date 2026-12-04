// Retains a client's screen for replay, held-session reads and private input.
import type { ScreenReadiness } from "./launchHosts.ts";
import {
  KeptClientScreen,
  type FrameScreen,
  type ScreenReplay,
} from "./keptClientScreen.ts";

export class ObservedTerminalScreen {
  private screen: KeptClientScreen | undefined;
  private readonly screenWaiters = new Set<(ended: boolean) => void>();

  constructor(
    size: { readonly cols: number; readonly rows: number },
    private readonly isTracked: () => boolean,
  ) {
    this.screen = new KeptClientScreen(size.cols, size.rows);
  }

  write(data: string): void {
    this.screen?.write(data);
    for (const observe of this.screenWaiters) observe(false);
  }

  resize(cols: number, rows: number): void {
    this.screen?.resize(cols, rows);
  }

  // The visible screen, after the writes so far have settled.
  async text(): Promise<string> {
    return (await this.snapshot())?.text ?? "";
  }

  replay(): Promise<ScreenReplay | undefined> {
    return this.screen?.replay() ?? Promise.resolve(undefined);
  }

  // The same recorded screen and cursor after queued output settles.
  private async snapshot(): Promise<FrameScreen | undefined> {
    const screen = this.screen;
    if (screen === undefined) return undefined;
    await screen.settled();
    return this.screen === screen
      ? { text: screen.text(), cursorVisible: screen.cursorVisible() }
      : undefined;
  }

  // A private caller observes this same screen until its prompt or lifetime ends.
  waitForScreen(ready: ScreenReadiness, signal: AbortSignal): Promise<boolean> {
    return new Promise((resolve) => {
      let finished = false;
      const settle = (shown: boolean) => {
        if (finished) return;
        finished = true;
        this.screenWaiters.delete(observe);
        signal.removeEventListener("abort", aborted);
        resolve(shown);
      };
      const aborted = () => {
        settle(false);
      };
      const observe = (ended: boolean) => {
        if (ended || signal.aborted || !this.isTracked()) {
          settle(false);
          return;
        }
        void this.snapshot().then((screen) => {
          if (finished) return;
          if (signal.aborted || !this.isTracked() || screen === undefined) {
            settle(false);
          } else if (ready(screen.text, screen.cursorVisible)) {
            settle(true);
          }
        });
      };
      this.screenWaiters.add(observe);
      signal.addEventListener("abort", aborted, { once: true });
      observe(false);
    });
  }

  dispose(): void {
    for (const observe of this.screenWaiters) observe(true);
    const screen = this.screen;
    this.screen = undefined;
    screen?.dispose();
  }
}
