// Git and GitHub supply committer dates as ISO 8601 instants.
const committerDatePattern =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export function usableCommitterDate(date: unknown): string | null {
  return typeof date === "string" && committerDatePattern.test(date)
    ? new Date(date).toISOString()
    : null;
}
