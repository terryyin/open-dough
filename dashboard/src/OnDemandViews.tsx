// Keep the Board and page navigation usable even if a deploy has replaced
// a requested module. Reload only on request, so reading is never interrupted.
import { lazy, Suspense, type ComponentProps, type ReactNode } from "react";
import { SidePanelHeader } from "./SidePanelHeader.tsx";
import { SidePanelControls } from "./SidePanelControls.tsx";
import type { Terminal } from "./Terminal.tsx";

function ReloadDashboard() {
  return (
    <p role="alert">
      This view could not load. Check your connection.{" "}
      <button
        type="button"
        className="frame-button"
        onClick={() => {
          window.location.reload();
        }}
      >
        Reload dashboard
      </button>
    </p>
  );
}

export const IntentOnPage = lazy(() =>
  import("./IntentPerspective.tsx")
    .then(({ IntentOnPage }) => ({ default: IntentOnPage }))
    .catch(() => ({ default: ReloadDashboard })),
);

export const RetainedFollowUpPerspective = lazy(() =>
  import("./RetainedFollowUpPerspective.tsx")
    .then(({ RetainedFollowUpPerspective }) => ({
      default: RetainedFollowUpPerspective,
    }))
    .catch(() => ({ default: ReloadDashboard })),
);

type TerminalProps = ComponentProps<typeof Terminal>;

function OpeningTerminal({
  children,
  onClose,
  maximized,
  offerMaximize,
  onMaximize,
}: TerminalProps & { children: ReactNode }) {
  return (
    <section className="side-panel" aria-label="Opening terminal">
      <SidePanelHeader>
        {children}
        <SidePanelControls
          onClose={onClose}
          maximized={maximized}
          offerMaximize={offerMaximize}
          onMaximize={onMaximize}
        />
      </SidePanelHeader>
    </section>
  );
}

function TerminalUnavailable(props: TerminalProps) {
  return (
    <OpeningTerminal {...props}>
      <ReloadDashboard />
    </OpeningTerminal>
  );
}

const SessionTerminal = lazy(() =>
  import("./Terminal.tsx")
    .then(({ Terminal }) => ({ default: Terminal }))
    .catch(() => ({ default: TerminalUnavailable })),
);

export function OnDemandTerminal(props: TerminalProps) {
  return (
    <Suspense
      fallback={
        <OpeningTerminal {...props}>
          <p role="status">Loading terminal…</p>
        </OpeningTerminal>
      }
    >
      <SessionTerminal {...props} />
    </Suspense>
  );
}
