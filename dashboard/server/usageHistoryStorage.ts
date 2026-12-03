import { z } from "zod";
import { launchHistoryDirectoryName } from "./launchRecordPaths.ts";

export const usageHistoryDocument = `${launchHistoryDirectoryName}/usage.json`;
export const pageDirectory = (file: string) => `${file}.pages`;

export const usagePageName = z.string().regex(/^[a-f0-9-]+\.json$/);
const pagedFormat = z.object({ format: z.literal("usage-pages-v1") });
export const usagePageManifest = pagedFormat.extend({
  version: z.literal(1),
  next: z.record(z.string(), z.number().int().nonnegative()),
  pages: z.record(z.string(), z.array(usagePageName)),
});

const collections = ["tasks", "observations", "associations", "gaps"] as const;
export type UsagePageCollection = (typeof collections)[number];

export function usagePageNames(
  pages: z.infer<typeof usagePageManifest>["pages"],
  kind: UsagePageCollection,
): string[] {
  return Object.entries(pages).flatMap(([key, names]) =>
    key.startsWith(`${kind}:`) ? names : [],
  );
}

export function referencedUsagePages(bytes: Buffer): Set<string> {
  const document: unknown = JSON.parse(bytes.toString("utf8"));
  if (!pagedFormat.safeParse(document).success) return new Set();
  const { pages } = usagePageManifest.parse(document);
  return new Set(collections.flatMap((kind) => usagePageNames(pages, kind)));
}
