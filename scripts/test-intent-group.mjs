// Select the discovered Distribution checks belonging to a configured Intent group.
import { readFileSync } from "node:fs";
import { declaredLocations } from "../Distribution/src/skills/dough-makeme/scripts/intent-location-settings.mjs";
import { locationSelectsRepositoryPath } from "../Distribution/src/skills/dough-makeme/scripts/intent-location-selection.mjs";

const [, , id] = process.argv;
const settingsPath = ".planning/open-dough.json";
const settings = declaredLocations(readFileSync(settingsPath, "utf8"));
const groups =
  settings.kind === "locations"
    ? settings.locations.filter(({ path, id }) => path === "Distribution" && id)
    : [];
const group = groups.find((location) => location.id === id);
if (
  group === undefined ||
  new Set(groups.map(({ id }) => id)).size !== groups.length
) {
  process.stderr.write(
    `FAIL: ${settingsPath} must uniquely declare Distribution Intent group ${id}.\n`,
  );
  process.exit(1);
}

const selected = [];
for (const path of readFileSync(0, "utf8").split("\0").filter(Boolean)) {
  const matches = groups.filter((location) =>
    locationSelectsRepositoryPath(path, location),
  );
  if (matches.length !== 1) {
    process.stderr.write(
      `FAIL: ${path} matches ${matches.length} Distribution Intent groups in ${settingsPath}.\n`,
    );
    process.exit(1);
  }
  if (matches[0] === group) selected.push(path);
}
if (selected.length === 0) {
  process.stderr.write(
    `FAIL: Distribution Intent group ${id} has no runnable checks.\n`,
  );
  process.exit(1);
}
selected.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
process.stdout.write(selected.map((path) => `${path}\0`).join(""));
