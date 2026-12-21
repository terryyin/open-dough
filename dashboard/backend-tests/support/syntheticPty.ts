// One native client whose reads and exit are driven by the test.
import type { IPty } from "@lydell/node-pty";

export function syntheticPty(onWrite?: (input: string) => void) {
  let data: ((chunk: string) => void) | undefined;
  let exited: (() => void) | undefined;
  const pty: Partial<IPty> = {
    cols: 80,
    rows: 24,
    onData(listener) {
      data = listener;
      return { dispose() {} };
    },
    onExit(listener) {
      exited = () => {
        listener({ exitCode: 0 });
      };
      return { dispose() {} };
    },
    resize() {},
    kill() {},
    write(input) {
      onWrite?.(input.toString());
    },
  };
  return {
    pty: pty as IPty,
    emit: (chunk: string) => data?.(chunk),
    exit: () => exited?.(),
  };
}
