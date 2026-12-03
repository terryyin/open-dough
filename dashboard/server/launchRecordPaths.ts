export const launchRecordsDocumentName = "agent-launches.json";
export const launchHistoryDirectoryName = "launch-history";

export function isLaunchHistoryMonth(file: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])\.jsonl$/.test(file);
}
