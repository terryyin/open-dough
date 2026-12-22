// Name each production build by the commit of the checkout it is built from.
// The page carries that identity in a `<meta>` of its head, and the build
// emits the same value as `deployment.json` beside `index.html`, so a page
// left open can tell that production now serves another deployment.
// The dev server gives neither: its hot reload already applies edits.

import type { Plugin } from "vite";
import {
  deploymentDocumentName,
  deploymentIdentityMeta,
  type DeploymentDocument,
} from "../src/deploymentIdentity.ts";
import { defaultGitOutputLimit, runGit } from "./gitRunner.ts";

export function deploymentIdentityPlugin(
  readCommit: () => Promise<string>,
): Plugin {
  let identity: string;
  return {
    name: "open-dough-deployment-identity",
    apply: "build",
    async buildStart() {
      identity = await readCommit();
    },
    transformIndexHtml: () => [
      {
        tag: "meta",
        attrs: { name: deploymentIdentityMeta, content: identity },
        injectTo: "head",
      },
    ],
    generateBundle() {
      const document: DeploymentDocument = { identity };
      this.emitFile({
        type: "asset",
        fileName: deploymentDocumentName,
        source: `${JSON.stringify(document)}\n`,
      });
    },
  };
}

// The commit checked out at `directory`. A build that cannot name its commit
// fails: its pages could never tell that they are outdated.
export async function checkoutCommit(directory: string): Promise<string> {
  try {
    const { stdout } = await runGit(["rev-parse", "--verify", "HEAD"], {
      cwd: directory,
      maxBuffer: defaultGitOutputLimit,
    });
    return stdout.trim();
  } catch (cause) {
    throw new Error(
      `A production build is named by its Git commit, and none could be read in ${directory}.`,
      { cause },
    );
  }
}
