// One host's clients now submitting cloud work. Each holds the checkout it
// started in until it closes, and one told to stop that stays is forced to end.
import type { SubmissionCheckout } from "./submissionCheckout.ts";

const closeGraceMs = 2_000;

export type SubmissionClient = {
  readonly stopping: boolean;
  stop(): void;
  // Its process has ended, so nothing uses its checkout any more.
  closed(): void;
};

export class SubmissionClients {
  readonly #running = new Set<SubmissionClient>();

  // Follows a client just started in `checkout`; `kill` signals it.
  follow(
    checkout: SubmissionCheckout,
    kill: (signal?: "SIGKILL") => void,
  ): SubmissionClient {
    const running = this.#running;
    let stopping = false;
    let force: NodeJS.Timeout | undefined;
    let released = () => {};
    checkout.heldUntil(
      new Promise((resolve) => {
        released = resolve;
      }),
    );
    const client: SubmissionClient = {
      get stopping() {
        return stopping;
      },
      stop() {
        if (stopping) return;
        stopping = true;
        kill();
        // One that stays must not keep its checkout, and so this server, open.
        force = setTimeout(() => {
          kill("SIGKILL");
        }, closeGraceMs);
      },
      closed() {
        clearTimeout(force);
        running.delete(client);
        released();
      },
    };
    running.add(client);
    return client;
  }

  // Ends the clients still running when the dashboard closes.
  stopAll() {
    for (const client of this.#running) client.stop();
  }
}
