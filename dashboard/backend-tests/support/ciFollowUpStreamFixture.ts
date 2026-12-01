import { repeatLedgerFacts } from "../../../Distribution/tests/support/ciFollowUpLedgerFacts.mjs";
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import { changeFollowUps, followUpKey } from "../../server/ciFollowUpStore.ts";
import {
  endpointIdentity,
  source,
  target,
} from "./landedCiFollowUpReadingCase.ts";

export async function openFollowUpRequest(revision: string) {
  const { landing, request } = repeatLedgerFacts({
    revision,
    repository: source.repository,
    submission: { kind: "accepted" },
  });
  const key = followUpKey(source.id, { target, revision });
  const entry = makeMe.aCiFollowUpEntry
    .with({
      project: source.id,
      target,
      revision,
      identity: endpointIdentity,
      eligible: true,
      receipts: [landing.receipt],
      request,
    })
    .please();
  await changeFollowUps(() => ({ landings: { [key]: entry } }));
  return { key, request };
}
