// The page and boundary of the traffic journeys (./board-traffic.spec.ts,
// ./done-history-traffic.spec.ts, ./session-traffic.spec.ts): a published
// start origin whose Dashboard the page opens through the counting port
// (./browserTraffic.ts), following its updates over a live event stream at the
// stream journeys' server pace.

import { streamServerEnv } from "../../dashboard/test-support/revisionStreamJourney.ts";
import { test as base } from "../../dashboard/test-support/support/unreadReportPage.ts";
import { countBrowserTraffic } from "./browserTraffic.ts";

export const test = base.extend<{
  traffic: Awaited<ReturnType<typeof countBrowserTraffic>>;
}>({
  preholdRevisionStreamSlots: false,
  extraEnv: streamServerEnv,
  traffic: async ({ dashboard }, use) => {
    const traffic = await countBrowserTraffic(dashboard.baseURL);
    await use(traffic);
    await traffic.close();
  },
  baseURL: async ({ traffic }, use) => {
    await use(traffic.baseURL);
  },
});
