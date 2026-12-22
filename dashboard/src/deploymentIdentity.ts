// How a production build names its deployment, shared by the build that says it
// (`../server/deploymentIdentityPlugin.ts`) and the page that reads it back
// (`./deploymentSource.ts`).

// The `<meta>` in the page's head that carries the identity it was built with.
export const deploymentIdentityMeta = "dough-deployment-identity";

// The document served beside the page, naming the deployment served now.
export const deploymentDocumentName = "deployment.json";

export type DeploymentDocument = { readonly identity: string };

export function isDeploymentDocument(
  body: unknown,
): body is DeploymentDocument {
  return (
    typeof body === "object" &&
    body !== null &&
    "identity" in body &&
    typeof body.identity === "string" &&
    body.identity !== ""
  );
}
