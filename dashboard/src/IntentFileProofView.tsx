// Held file evidence; the public wrapper independently adds local history.
import { ScopePath } from "./CiProofTable.tsx";
import { owningEntryOf } from "./ciScopeProof.ts";
import { unitCellsAt } from "./ciProofWording.ts";
import type { ScopeEvidence } from "./IntentScopeEvidence.tsx";
import { EvidenceKept, EvidenceNamed } from "./IntentScopeEvidenceLabels.tsx";
import {
  FileComparison,
  FileComparisonContent,
  FileProofTable,
} from "./IntentFileComparisonContent.tsx";
import type { ComparisonPreference } from "./IntentCiComparisonPreference.tsx";
import { ComparisonNamed } from "./IntentComparisonNamed.tsx";
import type { IntentTreeFile } from "./intentStoryOverlay.ts";
import {
  IntentScenarioProof,
  scenarioCasesAt,
} from "./IntentScenarioProof.tsx";
import "./intent-summary.css";

export function IntentFileProofView({
  path,
  treeFile,
  revision,
  evidence,
  preference,
  text,
}: {
  readonly path: string;
  readonly treeFile: IntentTreeFile | undefined;
  // The revision the tree shows, so summary evidence can name when it differs.
  readonly revision: string;
  readonly evidence: ScopeEvidence;
  readonly preference?: ComparisonPreference;
  // The file's source as read, from which a Gherkin file names its scenarios.
  readonly text?: string | undefined;
}) {
  if (evidence.kind === "none") {
    return (
      <>
        <EvidenceKept kept={evidence.kept} />
        <p
          className="intent-summary-evidence-absent"
          {...(evidence.checking ? { "aria-live": "polite" as const } : {})}
        >
          {evidence.line}
        </p>
      </>
    );
  }

  if (treeFile?.outside === true) {
    return (
      <>
        {evidence.kind === "comparison" || evidence.kind === "selection" ? (
          <ComparisonNamed evidence={evidence} />
        ) : (
          <EvidenceNamed evidence={evidence} revision={revision} />
        )}
        <p className="intent-summary-evidence-absent">
          No file-level CI evidence for this file.
        </p>
      </>
    );
  }

  if (evidence.kind === "comparison" || evidence.kind === "selection") {
    const compared = { path, treeFile, evidence };
    return preference === undefined ? (
      <FileComparison {...compared} />
    ) : (
      <FileComparisonContent {...compared} preference={preference} />
    );
  }

  const entry = owningEntryOf(evidence.summary.entries, path);
  if (entry === undefined) {
    return (
      <>
        <EvidenceNamed evidence={evidence} revision={revision} />
        <p className="intent-summary-evidence-absent">
          This CI proof summary declares no entry holding <code>{path}</code>.
        </p>
      </>
    );
  }
  const units = unitCellsAt(entry, path);
  const cells = units.map((unit) => unit.cells);
  const scenarios = scenarioCasesAt(
    units.map((unit) => unit.evidence),
    path,
  );

  return (
    <div className="intent-file-proof">
      <EvidenceNamed evidence={evidence} revision={revision} />
      <FileProofTable
        path={path}
        scope={<ScopePath path={path} />}
        cells={cells}
      />
      {scenarios !== undefined && text !== undefined && (
        <IntentScenarioProof path={path} text={text} {...scenarios} />
      )}
    </div>
  );
}
