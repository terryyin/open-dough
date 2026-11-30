// Whether this dashboard starts the next story a completed session names: on
// by default. The server keeps Off in
// `~/.open-dough/dashboard/automatic-start.json`; only these local endpoints
// write it. With it off, sessions' named next stories wait for a manual start.
import { z } from "zod";

export const automaticStartEndpoint = "/__automatic-start";
export const automaticStartSaveEndpoint = `${automaticStartEndpoint}/save`;

export const automaticStartSettingSchema = z.strictObject({
  enabled: z.boolean(),
});
export type AutomaticStartSetting = z.infer<typeof automaticStartSettingSchema>;
