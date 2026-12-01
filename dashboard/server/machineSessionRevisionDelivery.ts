// Open revision streams depend on the same settled machine sample as HTTP
// reads and alerts. While a viewer waits, fill a gap in that recurring demand.
import { machineSessionsConfirmationMs } from "../src/machineSessionsRevision.ts";
import { configuredLimit } from "./configuredLimit.ts";

export const machineSessionObservationPaceMs = (): number =>
  configuredLimit("DOUGH_ALERT_CHECK_MS", 15_000);

export type SubscribeMachineSessionRevision = (
  signal: AbortSignal,
  send: (revision: string) => void,
) => void;

type Viewer = {
  readonly confirm: (revision: string, at: number) => void;
  readonly initial: (revision: string) => void;
  readonly leave: () => void;
};

export class MachineSessionRevisionDelivery {
  private readonly viewers = new Set<Viewer>();
  private lifetime: AbortController | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private sample:
    { readonly revision: string; readonly at: number } | undefined;
  private closed = false;

  constructor(
    private readonly observe: (
      signal: AbortSignal,
    ) => Promise<{ readonly revision: string }>,
    private readonly reuseMs: number,
  ) {}

  readonly subscribe: SubscribeMachineSessionRevision = (signal, send) => {
    if (signal.aborted || this.closed) return;
    let sent: { readonly revision: string; readonly at: number } | undefined;
    const viewer: Viewer = {
      confirm: (revision, at) => {
        if (
          sent?.revision === revision &&
          at - sent.at < machineSessionsConfirmationMs
        )
          return;
        sent = { revision, at };
        send(revision);
      },
      initial: (revision) => {
        if (sent === undefined) viewer.confirm(revision, Date.now());
      },
      leave: () => {
        signal.removeEventListener("abort", viewer.leave);
        this.viewers.delete(viewer);
        if (this.viewers.size !== 0) return;
        this.lifetime?.abort();
        this.lifetime = undefined;
        clearTimeout(this.timer);
      },
    };
    this.viewers.add(viewer);
    signal.addEventListener("abort", viewer.leave, { once: true });
    if (this.lifetime === undefined) {
      this.lifetime = new AbortController();
      void this.ensureSample(this.lifetime.signal, true);
    } else if (
      this.sample !== undefined &&
      Date.now() - this.sample.at < this.fallbackMs()
    ) {
      viewer.initial(this.sample.revision);
    }
  };

  settled(revision: string): void {
    const at = Date.now();
    this.sample = { revision, at };
    for (const viewer of this.viewers) viewer.confirm(revision, at);
  }

  close(): void {
    this.closed = true;
    for (const viewer of this.viewers) viewer.leave();
  }

  private fallbackMs(): number {
    return machineSessionObservationPaceMs() + this.reuseMs;
  }

  private async ensureSample(
    signal: AbortSignal,
    first = false,
  ): Promise<void> {
    const departed = () => signal.aborted;
    if (departed()) return;
    // Give the alert observer its next scheduled turn and a reuse window.
    // Another settled HTTP or alert sample moves this deadline forward too.
    const interval = this.fallbackMs();
    if (first || Date.now() >= (this.sample?.at ?? 0) + interval) {
      try {
        const { revision } = await this.observe(signal);
        // A reusable sample does not settle again.
        if (!departed())
          for (const viewer of this.viewers) viewer.initial(revision);
      } catch {
        // No confirmation has been made. Retry while a viewer remains.
      }
    }
    if (departed()) return;
    const remaining = (this.sample?.at ?? 0) + interval - Date.now();
    this.timer = setTimeout(
      () => void this.ensureSample(signal),
      remaining > 0 ? remaining : interval,
    );
  }
}
