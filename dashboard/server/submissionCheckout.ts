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
  // Leaves the folder when released, for what the developer must do in it.
  keep(): void;
  // Removes the folder once every client started here has closed.
  release(): Promise<void>;
};

// The directory one checkout is made in.
export type SubmissionFolder = {
  readonly path: string;
  // Makes it new and empty, or rejects without touching what is not its own.
  make(): Promise<void>;
  // Removes only what `make` made.
  remove(): Promise<void>;
  // Ends its use and leaves it there.
  leave(): void;
};

// A folder of this launch alone, already made.
function temporaryFolder(): SubmissionFolder {
  const folder = mkdtempSync(path.join(tmpdir(), "open-dough-submission-"));
  return {
    path: folder,
    make: () => Promise.resolve(),
    remove: () => rm(folder, { recursive: true, force: true, maxRetries: 3 }),
    leave: () => {},
  };
}

// Checkouts not yet removed, each with its removal.
const removals = new Set<Promise<void>>();

// Settles once every checkout made so far is removed, so a closing server
// leaves none behind. Its clients must be told to close first.
export async function submissionCheckoutsRemoved(): Promise<void> {
  await Promise.all(removals);
}

function ownedCheckout(folder: SubmissionFolder): SubmissionCheckout {
  const held: Promise<void>[] = [];
  let kept = false;
  let released = () => {};
  const removal = new Promise<void>((resolve) => {
    released = resolve;
  })
    .then(() => Promise.allSettled(held))
    .then(() => {
      if (!kept) return folder.remove();
      folder.leave();
      return undefined;
    })
    .catch((error: unknown) => {
      console.warn(
        `Could not remove the cloud submission checkout ${folder.path}: ${String(error)}`,
      );
    })
    .finally(() => removals.delete(removal));
  removals.add(removal);
  return {
    path: folder.path,
    keep: () => {
      kept = true;
    },
    heldUntil: (closed) => {
      held.push(closed);
    },
    release: () => {
      released();
      return removal;
    },
  };
}

// Builds and verifies the checkout in `folder`, or removes it and rejects.
export async function submissionCheckout(
  source: PublishedSource,
  revision: string,
  signal: AbortSignal,
  fixed?: SubmissionFolder,
): Promise<SubmissionCheckout> {
  signal.throwIfAborted();
  // Tracked in the turn it is made, so a closing server never misses it.
  const folder = fixed ?? temporaryFolder();
  const checkout = ownedCheckout(folder);
  try {
    await folder.make();
    await buildPublishedOnly(checkout.path, source, revision, signal);
    await verifyPublishedOnly(checkout.path, source, revision, signal);
    signal.throwIfAborted();
    return checkout;
  } catch (error) {
    await checkout.release();
    throw error;
  }
}
