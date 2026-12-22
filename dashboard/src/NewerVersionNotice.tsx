// The offer to refresh a page that production has left behind: a row directly
// beneath the banner, in the page column. While the page is visible it asks at
// the revision checks' pace (`./revisionCheckSchedule.ts`) which deployment is
// served; one that differs from the page's own is newer, and it asks no more.
// Only the developer reloads the page. A check that fails, or stays unanswered
// for a whole interval, keeps the pace. A page without an identity never asks.
// Moving between pages with and without a shown project mounts it anew, and
// its next check shows the notice again.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { DeploymentSource } from "./deploymentSource.ts";
import { keepHeight } from "./measuredHeight.ts";
import { usePageVisibility } from "./pageVisibility.ts";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import "./newer-version-notice.css";

export function NewerVersionNotice(deployment: DeploymentSource) {
  return deployment.loaded === undefined ? null : (
    <NoticeOnBuiltPage {...deployment} />
  );
}

function NoticeOnBuiltPage({ loaded, readServed, reload }: DeploymentSource) {
  const newer = useNewerServed(loaded, readServed);
  const notice = useRef<HTMLDivElement>(null);
  // Popovers that fill the room below the banner leave the notice's out.
  useLayoutEffect(() => {
    if (!newer || notice.current === null) return;
    return keepHeight(
      notice.current,
      document.documentElement,
      "--newer-version-notice-height",
    ).stop;
  }, [newer]);
  // The empty region stays in the page, so what it says next is announced.
  return (
    <div ref={notice} className="newer-version-notice" role="status">
      {newer && (
        <>
          <span>A newer Dashboard version is available</span>
          <button type="button" className="frame-button" onClick={reload}>
            Refresh
          </button>
        </>
      )}
    </div>
  );
}

function useNewerServed(
  loaded: DeploymentSource["loaded"],
  readServed: DeploymentSource["readServed"],
): boolean {
  const { visibility, settleRevealed } = usePageVisibility();
  const [newer, setNewer] = useState(false);
  // Each settled check that found nothing newer schedules the next one.
  const [checksSettled, setChecksSettled] = useState(0);
  useEffect(() => {
    if (newer || visibility === "hidden") return;
    const checking = new AbortController();
    const keepPace = () => {
      if (checking.signal.aborted) return;
      settleRevealed();
      setChecksSettled((settled) => settled + 1);
    };
    const check = () => {
      waiting = setTimeout(keepPace, checkIntervalMs);
      readServed(checking.signal).then((served) => {
        if (checking.signal.aborted) return;
        if (served === loaded) keepPace();
        else setNewer(true);
      }, keepPace);
    };
    let waiting = setTimeout(
      check,
      visibility === "revealed" ? 0 : checkIntervalMs,
    );
    return () => {
      clearTimeout(waiting);
      checking.abort();
    };
  }, [checksSettled, loaded, newer, readServed, settleRevealed, visibility]);
  return newer;
}
