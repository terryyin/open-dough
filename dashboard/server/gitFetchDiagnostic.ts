// Keep the first Git complaint through any later progress or error trailer.
// Bound each candidate even when stderr splits a long line across chunks.
const lineLimit = 4096;
const complaint = /^(?:fatal|error):/;

export function firstGitFetchDiagnostic() {
  let pending = "";
  let first: string | undefined;
  return {
    observe(chunk: string): void {
      if (first !== undefined) return;
      const lines = chunk.split(/[\r\n]/);
      const trailing = lines.pop() ?? "";
      for (const line of lines) {
        const candidate = (pending + line).slice(0, lineLimit);
        if (complaint.test(candidate)) {
          first = candidate;
          return;
        }
        pending = "";
      }
      pending = (pending + trailing).slice(0, lineLimit);
    },
    read: () => first ?? (complaint.test(pending) ? pending : undefined),
  };
}
