// Shared host facts only. Native commands and operations stay behind the
// server's LaunchHost boundary; a known identity need not have a runtime.
import { agentHosts } from "../../Distribution/src/skills/dough-product-backlog/scripts/product-backlog-agent-profile.mjs";

export type HostIdentity = (typeof agentHosts)[number];
export type HostDescription = {
  readonly name: string;
  readonly branchNamespace: string;
  readonly models: Readonly<Record<string, { readonly name: string }>>;
  // Reasoning efforts this host accepts for every model. A host without a
  // model catalog offers only this list. A catalog host offers the same list
  // beside whatever models the catalog returns, so a new model needs no new
  // effort entry. A launch that chooses none is given the host's default
  // effort when it names one, so its session and record keep the effort
  // passed. A dialog opens on that default and names it as Open Dough's;
  // other efforts may name their measured cost beside them.
  readonly efforts?: readonly string[];
  readonly defaultEffort?: string;
  readonly effortCosts?: Readonly<Record<string, string>>;
  readonly skillSigil?: string;
  readonly uncertaintyHint?: string;
  readonly nativeCheckAdvice?: string;
  readonly unofferedModelExplanation?: string;
  readonly unavailableSessionExplanation?: string;
  readonly unknownObservation?: {
    readonly label: string;
    readonly note: string;
  };
  // Presence offers the host's transient native model catalog in the dialog;
  // its runtime boundary supplies `options`.
  readonly modelCatalog?: {
    readonly defaultLabel: string;
    readonly reading: string;
    readonly unreadable: string;
    readonly defaultNote: string;
    readonly unavailable: string;
    readonly stale: string;
    readonly unverified: string;
    // Follows a listed model's description when one is chosen.
    readonly chosenNote?: string;
  };
};

const cursorName = "GraphBuild";

export function cursorModelVerificationMessage(
  reason?: string,
  recovery = `Retry, or use your ${cursorName} setting.`,
): string {
  return [
    `${cursorName} model choices could not be verified.`,
    reason,
    recovery,
  ]
    .filter((part) => part !== undefined)
    .join(" ");
}

export const hostDescriptions = {
  claude: {
    name: "Claude Code",
    branchNamespace: "claude/",
    skillSigil: "/",
    models: {
      fable: { name: "Fable" },
      opus: { name: "Opus" },
      sonnet: { name: "Sonnet" },
    },
    efforts: ["low", "medium", "high", "xhigh", "max"],
    defaultEffort: "medium",
    // Median Opus slice-agent cost relative to medium, measured November
    // 2026; none was measured for low.
    effortCosts: {
      high: "about 3× the cost of medium",
      xhigh: "about 3× the cost of medium",
      max: "about 7× the cost of medium",
    },
    uncertaintyHint: "Check `claude agents` for it.",
    nativeCheckAdvice:
      "Check `claude agents` before continuing: continuing starts its session again unless its kept evidence resumes it.",
    unavailableSessionExplanation: "Claude Code no longer lists this session.",
    unknownObservation: {
      label: "State unknown",
      note: "Claude Code's session list could not be read",
    },
  },
  codex: {
    name: "Codex",
    unavailableSessionExplanation:
      "This conversation is no longer available in Codex.",
    unknownObservation: {
      label: "Live observation unavailable",
      note: "Continue this conversation in Codex",
    },
    branchNamespace: "codex/",
    skillSigil: "$",
    models: {},
    modelCatalog: {
      defaultLabel: "Use Codex setting",
      reading: "Reading Codex model choices… You can use the Codex setting.",
      unreadable:
        "Codex model choices could not be read. Retry, or use the Codex setting.",
      defaultNote:
        "Codex resolves its configured model in the launch workspace.",
      unavailable:
        "This model is unavailable. Choose another model or use the Codex setting.",
      stale:
        "The selected Codex model is no longer available. Choose another model or use the Codex setting.",
      unverified:
        "Codex model choices could not be verified. Retry, or use the Codex setting.",
    },
    uncertaintyHint:
      "Check the dashboard history and native Codex conversations for it.",
    nativeCheckAdvice:
      "Check the dashboard history and native Codex conversations before continuing; a recorded conversation is resumed, never submitted again.",
  },
  cursor: {
    name: cursorName,
    branchNamespace: "cursor/",
    // This invocation spells a skill as `/dough-execute-plan`.
    skillSigil: "/",
    models: {},
    // The CLI's `--reasoning-effort` vocabulary, one set for every model.
    efforts: ["low", "medium", "high", "xhigh"],
    modelCatalog: {
      defaultLabel: `Default (your ${cursorName} setting)`,
      reading: `Reading ${cursorName} model choices… You can use your ${cursorName} setting.`,
      unreadable: `${cursorName} model choices could not be read. Retry, or use your ${cursorName} setting.`,
      defaultNote: `${cursorName} starts with your current ${cursorName} model setting.`,
      unavailable: `This model is unavailable. Choose another model or use your ${cursorName} setting.`,
      stale: `The selected ${cursorName} model is no longer available. Choose another model or use your ${cursorName} setting.`,
      unverified: cursorModelVerificationMessage(),
      chosenNote: "The chosen model applies to this session only.",
    },
    // A recorded session the runner does not hold. A held screen, and a runner
    // that is not running or cannot be reached, supply their own words.
    unknownObservation: {
      label: "Activity unknown",
      note: `${cursorName} has no passive status for this session`,
    },
  },
} as const satisfies Record<HostIdentity, HostDescription>;

export function hostDescription(host: HostIdentity): HostDescription {
  return hostDescriptions[host];
}

// A skill as `host` spells its invocation at the start of a first input, such
// as `/dough-execute-plan` or `$dough-execute-plan`.
export function skillInvocation(host: HostIdentity, skill: string): string {
  return `${hostDescription(host).skillSigil ?? ""}${skill}`;
}

// Offered launch hosts have a skill invocation. The server still checks
// runtime availability.
export const launchHosts = agentHosts.filter(
  (host) => hostDescription(host).skillSigil !== undefined,
);

export type LaunchModel = string;

// Static legacy names remain readable; dynamic requested IDs render verbatim.
// Admission checks each host’s offerings separately.
export const launchModels = Object.assign(
  {},
  ...agentHosts.map((host) => hostDescription(host).models),
) as Readonly<Record<LaunchModel, { readonly name: string }>>;

export const launchModelAliases = Object.keys(launchModels) as [
  LaunchModel,
  ...LaunchModel[],
];

export function launchModelName(
  host: HostIdentity,
  model: LaunchModel,
): string {
  const offered = hostDescription(host).models;
  return Object.hasOwn(offered, model)
    ? (offered[model]?.name ?? model)
    : Object.hasOwn(launchModels, model)
      ? (launchModels[model]?.name ?? model)
      : model;
}
