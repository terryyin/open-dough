// Authenticated requests for Board record bytes. History enrichment, which
// still consults GitHub, uses other requests and has its own observations.

export function boardRecordReadsAt(urls: readonly string[], revision: string) {
  return urls
    .map((url) => new URL(url).searchParams)
    .filter(
      (query) =>
        query.get("source") === "open-dough" &&
        query.get("revision") === revision &&
        !query.has("committed"),
    );
}

export function boardPathsAt(urls: readonly string[], revision: string) {
  return boardRecordReadsAt(urls, revision).flatMap((query) => {
    const path = query.get("path");
    return path === null ? [] : [path];
  });
}
