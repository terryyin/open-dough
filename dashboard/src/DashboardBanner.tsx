import { useLayoutEffect, useRef } from "react";
import { Settings } from "lucide-react";
import { MessagesControl } from "./AutomaticStartMessages.tsx";
import { IconButton } from "./Icon.tsx";
import { keepHeight } from "./measuredHeight.ts";
import { ProjectSelect } from "./ProjectSelect.tsx";
import { SessionsButton } from "./SessionsSidebar.tsx";
import type { DashboardConnection } from "./dashboardConnection.ts";
import type { PublishedSource } from "./publishedSource.ts";

export function DashboardBanner({
  connection,
  source,
  onOpenSettings,
  onSelect,
}: {
  readonly connection?: DashboardConnection | undefined;
  readonly source: PublishedSource | undefined;
  readonly onOpenSettings: () => void;
  readonly onSelect: (next: PublishedSource) => void;
}) {
  const banner = useRef<HTMLElement>(null);
  const connectionLabel = `Dashboard connection: ${connection === "awaiting" ? "awaiting updates since return" : connection === "connected" ? "updates received since return" : "disconnected"}`;

  // Keep the banner footprint available to layout measurements.
  useLayoutEffect(() => {
    const element = banner.current;
    if (!element) return;
    const { stop } = keepHeight(
      element,
      document.documentElement,
      "--banner-height",
    );
    return stop;
  }, []);

  return (
    <header className="banner" ref={banner} data-connection={connection}>
      <SessionsButton connection={connection} />
      {connection !== undefined && (
        <span
          role="img"
          className="visually-hidden"
          aria-label={connectionLabel}
        >
          {connectionLabel}
        </span>
      )}
      {source !== undefined && (
        <ProjectSelect source={source} onSelect={onSelect} />
      )}
      <MessagesControl />
      <SettingsGear onOpen={onOpenSettings} />
    </header>
  );
}

// The entry to System settings: the gear at the far end of the banner, on
// the dashboard and on the page shown while no project is configured.
export function SettingsGear({ onOpen }: { readonly onOpen: () => void }) {
  return (
    <IconButton
      label="System settings"
      icon={Settings}
      align="end"
      groupClassName="settings-control"
      onClick={onOpen}
    />
  );
}
