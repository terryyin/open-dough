// One server's shared observation of `records`, whose observed inputs move
// with each update, read through the admitted sessions request and written
// gzip-accepting as the HTTP answer.
import { makeMe } from "../../../Distribution/tests/support/makeMe.mjs";
import {
  agentLaunchEndpoint,
  type LaunchWithState,
} from "../../src/agentLaunch.ts";
import {
  sessionHistoryQuery,
  type SessionHistory,
} from "../../src/sessionHistory.ts";
import { launchResponse } from "../../server/agentLaunchResponse.ts";
import { MachineSessionObservation } from "../../server/machineSessionObservation.ts";
import { sessionsRequest } from "../../server/sessionsAdmission.ts";

const staying = new AbortController().signal;

export function observedMachine(initial: readonly LaunchWithState[]) {
  let records = initial;
  let inputs = 0;
  const observation = new MachineSessionObservation(
    () => Promise.resolve(makeMe.aMachineAnswer.observing(...records).please()),
    () => Promise.resolve([inputs]),
    { waitMs: 30_000, reuseMs: 1_000 },
  );
  return {
    update(updated: readonly LaunchWithState[]) {
      records = updated;
      inputs += 1;
    },
    async read({
      headers = {},
      history,
    }: {
      readonly headers?: Record<string, string>;
      readonly history?: SessionHistory;
    } = {}) {
      const url = new URL(`http://127.0.0.1${agentLaunchEndpoint}`);
      if (history !== undefined)
        url.search = sessionHistoryQuery(history).toString();
      const answer = await observation.answerFor(
        sessionsRequest(url, headers),
        staying,
      );
      const { body } = await launchResponse("gzip", {
        status: 200,
        ...answer,
      });
      const json: unknown = JSON.parse(answer.serialized);
      return { json, body, bytes: body.length };
    },
  };
}
