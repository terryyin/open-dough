// The confirmed Grok Build agent: its address and the provider branch it
// named. A pull-request address is left unread; this launch does not merge one.

export type Agent = {
  readonly id: string;
  readonly url: string;
  readonly branch?: string;
};

export function agentUrl(id: string): string {
  return `https://cursor.com/agents/${id}`;
}

// The provider branch on the confirmed agent, when it has named one.
export function providerBranch(
  agent: Record<string, unknown>,
): string | undefined {
  const git = agent["git"];
  if (git === null || typeof git !== "object") return undefined;
  const branches = (git as { branches?: unknown }).branches;
  if (!Array.isArray(branches)) return undefined;
  for (const item of branches) {
    if (item === null || typeof item !== "object") continue;
    const branch = (item as { branch?: unknown }).branch;
    if (typeof branch === "string" && branch.length > 0) return branch;
  }
  return undefined;
}

export function agentFrom(value: unknown, id: string): Agent | undefined {
  const found = agentRecord(value);
  if (found === undefined || found["id"] !== id) return undefined;
  const url = found["url"];
  if (url !== undefined && url !== agentUrl(id)) return undefined;
  const branch = providerBranch(found);
  return {
    id,
    url: agentUrl(id),
    ...(branch === undefined ? {} : { branch }),
  };
}

export function agentRecord(
  value: unknown,
): Record<string, unknown> | undefined {
  if (value === null || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const nested = "agent" in record ? record["agent"] : record;
  if (nested === null || typeof nested !== "object") return undefined;
  return nested as Record<string, unknown>;
}

export function errorMessage(value: unknown): string | undefined {
  if (value === null || typeof value !== "object" || !("error" in value))
    return undefined;
  const error = (value as { error?: { message?: unknown } }).error;
  return typeof error?.message === "string" ? error.message : undefined;
}
