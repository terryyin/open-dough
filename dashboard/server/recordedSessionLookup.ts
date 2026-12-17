// A kept session and the local folder where its native client can run.
import { isCloudSession } from "../src/hostSession.ts";
import type { LaunchRecord } from "../src/agentLaunch.ts";
import type { PublishedSource } from "../src/publishedSource.ts";
import type { SessionReference } from "../src/sessionReference.ts";
import { keptSession } from "./launchRecordStore.ts";
import { executionCheckout } from "./executionCheckout.ts";
import {
  folderExists,
  machineFolder,
  type LocalFolder,
} from "./localFolder.ts";

export type Recorded =
  | {
      readonly kind: "recorded";
      readonly record: LaunchRecord;
      readonly folder: LocalFolder;
    }
  | { readonly kind: "unrecorded" }
  | { readonly kind: "folder-not-found"; readonly folder: LocalFolder };

// Cloud resume names its thread alone and needs no local checkout.
export async function lookupRecordedSession(
  source: PublishedSource,
  session: SessionReference,
): Promise<Recorded> {
  const record = await keptSession(source.id, session);
  if (record === undefined) {
    return { kind: "unrecorded" };
  }
  if (isCloudSession(record.session))
    return { kind: "recorded", record, folder: machineFolder() };
  const folder = executionCheckout(source);
  return (await folderExists(folder))
    ? { kind: "recorded", record, folder }
    : { kind: "folder-not-found", folder };
}
