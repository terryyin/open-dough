// Which deployment this page was loaded from, which one is served now, and the
// reload that opens it, for the notice (`./NewerVersionNotice.tsx`).

import {
  deploymentDocumentName,
  deploymentIdentityMeta,
  isDeploymentDocument,
} from "./deploymentIdentity.ts";

export type DeploymentSource = {
  // Absent on a page no production build made, as in development.
  readonly loaded: string | undefined;
  // Rejects when no readable identity is served.
  readonly readServed: (signal: AbortSignal) => Promise<string>;
  readonly reload: () => void;
};

// The address is relative to the page's, and never answered from the
// browser's cache. An older deployment answers it with its page.
export async function readServedDeployment(
  signal: AbortSignal,
): Promise<string> {
  const response = await fetch(deploymentDocumentName, {
    signal,
    cache: "no-store",
  });
  if (!response.ok)
    throw new Error(`The served deployment answered ${response.status}.`);
  const body: unknown = await response.json();
  if (!isDeploymentDocument(body))
    throw new Error("The served deployment names no identity.");
  return body.identity;
}

export const pageDeployment: DeploymentSource = {
  loaded: document.querySelector<HTMLMetaElement>(
    `meta[name="${deploymentIdentityMeta}"]`,
  )?.content,
  readServed: readServedDeployment,
  reload: () => {
    window.location.reload();
  },
};
