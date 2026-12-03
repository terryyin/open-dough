// The name a host session was given natively, as the fake hosts record it. A
// completed card shows no done name, so journeys read the rename here.
type ClaudeListing = { claudeListing(): Record<string, unknown>[] };
type CodexCalls = {
  readonly calls: readonly { method: string; params?: unknown }[];
};

export const claudeSessionNameOf = (dashboard: ClaudeListing, id: string) =>
  dashboard
    .claudeListing()
    .find((each) => each["id"] === id || each["sessionId"] === id)?.["name"];

export const codexThreadNameOf = (native: CodexCalls, threadId: string) =>
  native.calls
    .filter((call) => call.method === "thread/name/set")
    .map((call) => call.params as { threadId?: string; name?: string })
    .filter((params) => params.threadId === threadId)
    .at(-1)?.name;
