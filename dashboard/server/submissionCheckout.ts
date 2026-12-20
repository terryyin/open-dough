// The disposable checkout a cloud submission's client starts in, from its
// making until the last client in it closes. A provider may clone the origin
// or bundle that folder; from here both reach published content alone
// (`./submissionContents.ts`), verified before any client may start.
import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import type { PublishedSource } from "../src/publishedSource.ts";
import {
  buildPublishedOnly,
  verifyPublishedOnly,
} from "./submissionContents.ts";

export type SubmissionCheckout = {
  readonly path: string;
  // A client started here uses the folder until `closed` settles.
  heldUntil(closed: Promise<void>): void;
  // Removes the folder once every client started here has closed.
  release(): Promise<void>;
};

// Checkouts not yet removed, each with its removal.
const removals = new Set<Promise<void>>();

// Settles once every checkout made so far is removed, so a closing server
// leaves none behind. Its clients must be told to close first.
export async function submissionCheckoutsRemoved(): Promise<void> {
  await Promise.all(removals);
}

// `folder` is this launch's own new directory.
function ownedCheckout(folder: string): SubmissionCheckout {
  const held: Promise<void>[] = [];
  let released = () => {};
  const removal = new Promise<void>((resolve) => {
    released = resolve;
  })
    .then(() => Promise.allSettled(held))
    .then(() => rm(folder, { recursive: true, force: true, maxRetries: 3 }))
    .catch((error: unknown) => {
      console.warn(
        `Could not remove the cloud submission checkout ${folder}: ${String(error)}`,
      );
    })
    .finally(() => removals.delete(removal));
  removals.add(removal);
  return {
    path: folder,
    heldUntil: (closed) => {
      held.push(closed);
    },
    release: () => {
      released();
      return removal;
    },
  };
}

// Builds and verifies the checkout, or removes it and rejects.
export async function submissionCheckout(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
): Promise<SubmissionCheckout> {
  signal.throwIfAborted();
  // Made and tracked in one turn, so a closing server never misses it.
  const checkout = ownedCheckout(
    mkdtempSync(path.join(tmpdir(), "open-dough-submission-")),
  );
  try {
    await buildPublishedOnly(checkout.path, source, revision, signal);
    await verifyPublishedOnly(checkout.path, source, revision, signal);
    signal.throwIfAborted();
    return checkout;
  } catch (error) {
    await checkout.release();
    throw error;
  }
}
