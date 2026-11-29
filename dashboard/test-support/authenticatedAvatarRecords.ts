// The agent profiles and avatar images the authenticated avatar read spec
// (authenticated-avatar.spec.ts) publishes beside an empty backlog. At the
// first revision each listed profile's addition matched an account, or none,
// whose avatar source GitHub names usably or not, and whose image the avatar
// host serves or fails to. At a later revision GitHub names a newer version of
// Yui's human's avatar.

import type { RepositoryBuilder } from "../../Distribution/tests/support/repositoryTestData.mjs";
import { makeMe } from "../../Distribution/tests/support/makeMe.mjs";
import {
  publishes,
  type AvatarAnswer,
  type AvatarAnswerer,
  type RepositoryAnswerer,
} from "./support/fakeGitHub.ts";
import { madeCommitAnswer } from "./pathHistoryAnswers.ts";
import {
  avatarPng,
  avatarServerError,
  avatarsAt,
  onAvatarHost,
} from "./avatarAnswers.ts";
import { backlogApart, describedRevisions } from "./describedRevisions.ts";

export const agents = ".planning/agents";

type Account = { readonly login: string; readonly avatarUrl: string };

// Each listed profile's addition, by its agent's file name: the account it
// matched, if any, and the avatar address GitHub named for that account.
const additions = {
  "yui-chan.json": { login: "terryyin", avatarUrl: onAvatarHost("/u/301") },
  "akiho-chan.json": undefined,
  "yuma-chan.json": {
    login: "rae",
    avatarUrl: "https://avatars.example.com/u/302?v=4",
  },
  "sola-chan.json": {
    login: "hugh",
    avatarUrl: "http://avatars.githubusercontent.com/u/303?v=4",
  },
  "kirara-chan.json": {
    login: "quinn",
    avatarUrl: "https://avatars.githubusercontent.com/u/304?v=4&s=9999",
  },
  "mana-chan.json": { login: "fay", avatarUrl: onAvatarHost("/u/305") },
  "rina-chan.json": { login: "svg", avatarUrl: onAvatarHost("/u/306") },
  "nana-chan.json": { login: "big", avatarUrl: onAvatarHost("/u/307") },
  "maki-chan.json": { login: "moved", avatarUrl: onAvatarHost("/u/308") },
  "airi-chan.json": { login: "held", avatarUrl: onAvatarHost("/u/309") },
} satisfies Readonly<Record<string, Account | undefined>>;

type ProfileFile = keyof typeof additions;
const avatarFiles = Object.keys(additions) as ProfileFile[];

// Yui's addition at the later revision: the same account, whose avatar
// GitHub now names at a newer version.
const newerVersion = 5;
const laterAdditions = {
  "yui-chan.json": {
    login: "terryyin",
    avatarUrl: onAvatarHost("/u/301", newerVersion),
  },
};

const oversized: AvatarAnswer = {
  status: 200,
  contentType: "image/png",
  body: Buffer.alloc(1024 * 1024 + 1),
};

const avatarsByPath = avatarsAt({
  "/u/301": avatarPng(4),
  "/u/302": avatarPng(4),
  "/u/303": avatarPng(4),
  "/u/304": avatarPng(4),
  "/u/305": avatarServerError,
  "/u/306": {
    status: 200,
    contentType: "image/svg+xml",
    body: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"),
  },
  "/u/307": oversized,
  "/u/308": {
    status: 302,
    contentType: "text/plain",
    body: Buffer.from("elsewhere"),
  },
  "/u/309": avatarPng(6),
});

// The newer version of /u/301 is a wider image than the earlier one.
export const newerAvatar = avatarPng(5);
export const avatarHost: AvatarAnswerer = (requested) =>
  requested.startsWith(`/u/301?v=${String(newerVersion)}&`)
    ? newerAvatar
    : avatarsByPath(requested);

function avatarProfile(file: string) {
  const name = file.split("-")[0] ?? "";
  return makeMe.anAgentProfile
    .preparing({
      name: `${name.charAt(0).toUpperCase()}${name.slice(1)}`,
      identity: "SEED-avatar#story",
    })
    .please();
}

const earlierHistory = avatarFiles.reduce<RepositoryBuilder<ProfileFile>>(
  (history, file) =>
    history.withRevision(file, { agentProfiles: [avatarProfile(file)] }),
  makeMe.aRepository,
);

export const avatarHistory = earlierHistory
  .withRevision("earlier", {})
  .withRevision("released", {
    remove: avatarFiles.map((file) => `${agents}/${file}`),
  })
  .withRevision("later", {
    agentProfiles: Object.keys(laterAdditions).map(avatarProfile),
  })
  .please();

export function publishedRevisions(
  pins: Readonly<
    Record<ProfileFile | "earlier" | "released" | "later", string>
  >,
): RepositoryAnswerer {
  const published = describedRevisions(avatarHistory, pins);
  const [answerEarlier, answerLater] = [
    publishes(backlogApart(published.earlier)),
    publishes(backlogApart(published.later)),
  ];
  const accountsByCommit = new Map<string, Account | undefined>(
    avatarFiles.map((file) => [pins[file], additions[file]]),
  );
  accountsByCommit.set(pins.later, laterAdditions["yui-chan.json"]);
  return (call) => {
    const { request } = call;
    if (request.kind === "commit" && accountsByCommit.has(request.sha)) {
      return Promise.resolve(
        madeCommitAnswer({
          sha: request.sha,
          committer: "Some Human",
          files: [],
          ...accountsByCommit.get(request.sha),
        }),
      );
    }
    const isLater = "revision" in request && request.revision === pins.later;
    return (isLater ? answerLater : answerEarlier)(call);
  };
}
