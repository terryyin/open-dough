// The profile histories and avatar images the credited-human journey
// (agent-roster-avatar.spec.ts) publishes beside the agent roster's records
// (agentRosterRecords.ts), whose names profile-addition-latency.spec.ts also
// credits. At the first revision, the Taken profile's current allocation was
// added by an account whose avatar the avatar host serves, after an older
// allocation of the same rotating name by another account and before a
// modification by a third; the Preparing profile's addition matches no
// account; one account names an avatar off GitHub's avatar host; one
// account's avatar cannot be fetched; one history ends at a rename; and the
// account lookup for one addition fails. At the second revision
// the Taken agent was released and
// allocated again by an account with another avatar, and the Preparing agent
// by the first revision's credited account.

import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import { renderAgentProfile } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";
import {
  openDoughFacts,
  takenIdentity,
  queuedIdentity,
} from "./agentRosterRecords.ts";
import {
  avatarPng,
  avatarServerError,
  avatarsAt,
  onAvatarHost,
} from "./avatarAnswers.ts";
import type { PathChange, PathHistories } from "./pathHistoryAnswers.ts";

const agents = ".planning/agents";

export const credited = "Terry Yin";
export const preparer = "Pat Preparer";
export const offHost = "Rae Rejected";
export const unfetched = "Fay Failed";
export const reallocator = "Nova Newcomer";
export const modifier = "Mo Modifier";
export const olderAllocator = "Olde Allocator";

// Each account's avatar path on GitHub's avatar host.
export const creditedAvatar = "/u/101";
export const offHostAvatar = "/u/102";
export const unfetchedAvatar = "/u/103";
export const reallocatorAvatar = "/u/104";
export const modifierAvatar = "/u/105";
export const olderAvatar = "/u/106";

// The widths the avatar host's images have, telling them apart on the page.
export const creditedWidth = 3;
export const reallocatorWidth = 5;

// The profiles naming work the backlog does not list, beside the roster's.
const retired = (name: string) =>
  makeMe.anAgentProfile
    .executing({
      name,
      identity: "SEED-098#another-retired-story",
      mode: "trunk",
      branch: "origin/main",
    })
    .please();

const committer = (name: string) => ({ name, email: "credit@example.test" });
const previousRina = "retired/rina-chan.json";
const rina = renderAgentProfile(retired("Rina"));
const [, kirara, yuma] = openDoughFacts.agentProfiles;
if (kirara === undefined || yuma === undefined) {
  throw new Error("The roster fixture must publish Kirara and Yuma.");
}

export const attributionHistory = makeMe.aRepository
  .withRevision("olderAkiho", {
    committer: committer(olderAllocator),
    agentProfiles: [retired("Akiho")],
    files: { [previousRina]: rina },
  })
  .withRevision("releasedOlderAkiho", {
    remove: [`${agents}/akiho-chan.json`],
  })
  .withRevision("addedAkiho", {
    committer: committer(credited),
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({ name: "Akiho", identity: takenIdentity, host: "claude" })
        .please(),
    ],
  })
  .withRevision("addedKirara", {
    committer: committer(preparer),
    agentProfiles: [kirara],
  })
  .withRevision("addedYuma", {
    committer: committer(offHost),
    agentProfiles: [yuma],
  })
  .withRevision("addedSola", {
    committer: committer(unfetched),
    agentProfiles: [retired("Sola")],
  })
  .withRevision("renamedRina", {
    remove: [previousRina],
    files: { [`${agents}/rina-chan.json`]: rina },
  })
  .withRevision("addedNana", { agentProfiles: [retired("Nana")] })
  .withRevision("first", {
    ...openDoughFacts,
    committer: committer(modifier),
  })
  .withRevision("releasedAkiho", {
    remove: [`${agents}/akiho-chan.json`],
  })
  .withRevision("reallocatedAkiho", {
    committer: { name: reallocator, email: "nova@example.test" },
    agentProfiles: [
      makeMe.anAgentProfile
        .executing({
          name: "Akiho",
          identity: takenIdentity,
          mode: "trunk",
          branch: "origin/main",
          host: "codex",
        })
        .please(),
    ],
  })
  .withRevision("releasedKirara", {
    remove: [`${agents}/kirara-chan.json`],
  })
  .withRevision("second", {
    committer: committer(credited),
    agentProfiles: [
      makeMe.anAgentProfile
        .preparing({
          name: "Kirara",
          identity: queuedIdentity,
          host: "cursor",
        })
        .please(),
    ],
  })
  .please();

// GitHub matches accounts to actual commits. Provision the modifier and
// older allocation too so the journey can detect if either is credited.
export const attributionDetails = (
  shas: Readonly<
    Record<(typeof attributionHistory.revisions)[number]["name"], string>
  >,
) => {
  const record = (
    revision: keyof typeof shas,
    name: string,
    account?: Pick<PathChange, "login" | "avatarUrl">,
    status: PathChange["status"] = "added",
  ): PathChange => ({
    sha: shas[revision],
    committer: name,
    status,
    ...account,
  });
  const akiho = `${agents}/akiho-chan.json`;
  const kirara = `${agents}/kirara-chan.json`;
  const addition = record("addedAkiho", credited, {
    login: "terryyin",
    avatarUrl: onAvatarHost(creditedAvatar),
  });
  const history: PathHistories = {
    [akiho]: [
      record(
        "first",
        modifier,
        { login: "mo-modifier", avatarUrl: onAvatarHost(modifierAvatar) },
        "modified",
      ),
      addition,
      record("olderAkiho", olderAllocator, {
        login: "olde",
        avatarUrl: onAvatarHost(olderAvatar),
      }),
    ],
    [kirara]: [record("addedKirara", preparer)],
    [`${agents}/yuma-chan.json`]: [
      record("addedYuma", offHost, {
        login: "rae",
        avatarUrl: `https://avatars.example.com${offHostAvatar}?v=4`,
      }),
    ],
    [`${agents}/sola-chan.json`]: [
      record("addedSola", unfetched, {
        login: "fay",
        avatarUrl: onAvatarHost(unfetchedAvatar),
      }),
    ],
  };
  return {
    first: { history },
    second: {
      history: {
        ...history,
        [akiho]: [
          record("reallocatedAkiho", reallocator, {
            login: "nova",
            avatarUrl: onAvatarHost(reallocatorAvatar),
          }),
        ],
        [kirara]: [
          record("second", credited, {
            login: "terryyin",
            avatarUrl: onAvatarHost(creditedAvatar),
          }),
        ],
      },
    },
  } satisfies Record<"first" | "second", { history: PathHistories }>;
};

// What GitHub's avatar host answers; the off-host avatar would be found if
// it were ever asked for, so only its refusal keeps it off the page.
export const avatarHost = avatarsAt({
  [creditedAvatar]: avatarPng(creditedWidth),
  [offHostAvatar]: avatarPng(7),
  [unfetchedAvatar]: avatarServerError,
  [reallocatorAvatar]: avatarPng(reallocatorWidth),
  [modifierAvatar]: avatarPng(9),
  [olderAvatar]: avatarPng(11),
});
