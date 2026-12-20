// Keep the Board and page navigation usable even if a deploy has replaced
// a requested module. Reload only on request, so reading is never interrupted.
import {
  useSyncExternalStore,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from "react";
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

// Start the import on first mount and keep its result across visits. A ready
// view can then open without waiting for Suspense's fallback timer.
function onDemand<Props extends object>(
  load: () => Promise<ComponentType<Props>>,
  Loading: ComponentType<Props>,
  Unavailable: ComponentType<Props> = ReloadDashboard,
) {
  let current = Loading;
  let request: Promise<void> | undefined;
  const listeners = new Set<() => void>();

  function show(view: ComponentType<Props>) {
    current = view;
    for (const changed of listeners) changed();
  }

  function subscribe(changed: () => void) {
    listeners.add(changed);
    request ??= load().then(show, () => {
      show(Unavailable);
    });
    return () => {
      listeners.delete(changed);
    };
  }

  return function OnDemandView(props: Props) {
    const View = useSyncExternalStore(subscribe, () => current);
    return <View {...props} />;
  };
}

function LoadingIntent() {
  return <p role="status">Loading Intent…</p>;
}

export const IntentOnPage = onDemand(
  () => import("./IntentPerspective.tsx").then((view) => view.IntentOnPage),
  LoadingIntent,
);

export const RetainedFollowUpPerspective = onDemand(
  () =>
    import("./RetainedFollowUpPerspective.tsx").then(
      (view) => view.RetainedFollowUpPerspective,
    ),
  LoadingIntent,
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

function LoadingTerminal(props: TerminalProps) {
  return (
    <OpeningTerminal {...props}>
      <p role="status">Loading terminal…</p>
    </OpeningTerminal>
  );
}

export const OnDemandTerminal = onDemand(
  () => import("./Terminal.tsx").then((view) => view.Terminal),
  LoadingTerminal,
  TerminalUnavailable,
);
