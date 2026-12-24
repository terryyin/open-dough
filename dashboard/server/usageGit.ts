// Immutable Git evidence shared by historical story and plan discovery.
// A usage Git read that does not finish is treated as missing evidence so one
// hung checkout cannot stall the offline import.
import { runGit } from "./gitRunner.ts";

const immutableReads = new Map<string, Promise<string | undefined>>();
const timedOutCwds = new Set<string>();

// Local Git reads finish well under this; a checkout whose listing never
// returns is abandoned so import can continue.
const usageGitTimeoutMs = 15_000;

export async function usageGit(
  cwd: string,
  args: string[],
  timeoutMs = usageGitTimeoutMs,
): Promise<string | undefined> {
  if (timedOutCwds.has(cwd)) return undefined;
  const read = async () => {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      return (
        await runGit(args, {
          cwd,
          maxBuffer: 8 * 1024 * 1024,
          signal: timeout,
        })
      ).stdout.trim();
    } catch {
      if (timeout.aborted) timedOutCwds.add(cwd);
      return undefined;
    }
  };
  if (
    !["show", "ls-tree", "log", "rev-parse"].includes(args[0] ?? "") ||
    !args.some((arg) => /^[a-f0-9]{40,64}(?::|$|\^)/i.test(arg))
  )
    return read();
  const key = JSON.stringify([cwd, args]);
  let pending = immutableReads.get(key);
  if (!pending) {
    pending = read();
    immutableReads.set(key, pending);
  }
  return pending;
}
