import { CheckedAt } from "./CheckedAt.tsx";
import type { MachineSessions } from "./agentLaunches.ts";
import { NearFutureDirection } from "./NearFutureDirection.tsx";
import { PreparationLegend } from "./PreparationLegend.tsx";
import type { PublishedSource } from "./publishedSource.ts";
import type { PublishedWork } from "./publishedWork.ts";
import { maintenanceRowText } from "./feedbackMaintenanceState.ts";

// Actions for the selected project's stories, independent of a URL destination.
// In the project feedback maintenance runs in, a line says when it is
// running or still due (`./feedbackMaintenanceState.ts`).
// Once origin confirmed the shown revision, the row ends with when.
export function ProjectActions({
  source,
  work,
  feedbackMaintenance,
  hidden,
}: {
  readonly source: PublishedSource;
  readonly work: PublishedWork | undefined;
  readonly feedbackMaintenance: MachineSessions["feedbackMaintenance"];
  readonly hidden: boolean;
}) {
  const showsPreparation =
    work &&
    [...work.taken, ...work.backlog].some(
      (entry) => entry.preparation !== undefined,
    );
  const maintenanceRow =
    feedbackMaintenance?.source === source.id
      ? feedbackMaintenance.row
      : undefined;
  return (
    <div className="project-actions" hidden={hidden}>
      {work && (
        <NearFutureDirection key={source.id} direction={work.direction} />
      )}
      <div className="project-actions-end">
        {maintenanceRow !== undefined && (
          <p role="status" className="quiet feedback-maintenance-due">
            {maintenanceRowText(maintenanceRow)}
          </p>
        )}
        {showsPreparation && <PreparationLegend />}
        {work?.confirmedAt !== undefined && (
          <p className="quiet board-checked-at">
            <CheckedAt at={work.confirmedAt} />
          </p>
        )}
      </div>
    </div>
  );
}
