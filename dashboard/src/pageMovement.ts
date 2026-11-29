// Keep a chosen part of the page readable while layout and native scrolling
// settle, until the developer moves around the page themselves.
import { readingBounds, readingRegionOf } from "./boardScroll.ts";
import { showColumnHolding } from "./columnPaging.ts";
import { prefersReducedMotion } from "./reducedMotion.ts";

// What tells that the developer moved around the page themselves.
const ownMoves = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

// Whether the element's start lies inside the scroll region's readingBounds
// (./boardScroll.ts), including when a tall card's end runs below the fold.
export function startIsReadable(element: Element): boolean {
  if (element.getClientRects().length === 0) return false;
  const at = element.getBoundingClientRect();
  const bounds = readingBounds(element);
  const visibleOn = (start: number, end: number, low: number, high: number) =>
    ((start + end) / 2 >= low && (start + end) / 2 <= high) ||
    (start <= low && end >= high);
  return (
    at.top >= bounds.top &&
    at.top <= bounds.bottom &&
    visibleOn(at.left, at.right, bounds.left, bounds.right)
  );
}

// A sidebar reveal can fit the story's start and its requested session by
// using less of the normal clearance above the card. If they cannot share
// the reading room, retain the story's usual reading edge.
function scrollTopToInclude(
  region: HTMLElement,
  start: Element,
  through: Element,
): number | undefined {
  const room = region.getBoundingClientRect();
  const bounds = readingBounds(start);
  const card = start.getBoundingClientRect();
  if (card.height > room.height) return undefined;
  const end = through.getBoundingClientRect().bottom;
  const fitTop = bounds.bottom - (end - card.top);
  const margin =
    Number.parseFloat(getComputedStyle(start).scrollMarginTop) || 0;
  const heading = start.closest(".column")?.querySelector(".column-header");
  const stickyBottom =
    heading && getComputedStyle(heading).position === "sticky"
      ? room.top + heading.getBoundingClientRect().height
      : bounds.top;
  if (
    fitTop < Math.max(bounds.top, stickyBottom) ||
    fitTop >= bounds.top + margin
  )
    return undefined;
  return region.scrollTop + card.top - fitTop;
}

// Scrolls a part of the page, such as a work's card, into view, smoothly or,
// when the developer asks for reduced motion, at once, leaving the keyboard
// where it is; a Board Column that hides it shows first. It keeps the
// part's beginning in view while the page changes size around it, as when
// facts read after the stories lengthen the cards above it, until the developer
// scrolls, points, types, moves the keyboard elsewhere on the Board, or the
// returned stop is called. Moves that `except` accepts are not the
// developer's own.
export function keepInView(
  element: Element,
  except?: (event: Event) => boolean,
  through?: Element,
): () => void {
  const content = element.closest(".board-row") ?? element;
  const region = readingRegionOf(element);
  const show = () => {
    window.addEventListener("scroll", progressed, true);
    window.addEventListener("scrollend", settled, true);
    showColumnHolding(element);
    const behavior = prefersReducedMotion() ? "auto" : "smooth";
    const covered =
      region?.matches(".board-scroll, .roster-scroll") &&
      document.querySelector(".page-maximized") !== null;
    const fitTop =
      region && through
        ? scrollTopToInclude(region, element, through)
        : undefined;
    if (region && fitTop !== undefined) {
      region.scrollTo({ top: fitTop, behavior: covered ? "auto" : behavior });
    } else if (region && covered) {
      // While maximized/covering, prefer scrollTop so the reading edge is set
      // even when scrollIntoView is unreliable against the hidden page column.
      const at = element.getBoundingClientRect();
      const bounds = readingBounds(element);
      const margin =
        Number.parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
      const top = Math.max(
        0,
        region.scrollTop + (at.top - bounds.top - margin),
      );
      region.scrollTop = top;
      element.scrollIntoView({ block: "nearest", behavior: "auto" });
    } else {
      element.scrollIntoView({ block: "start", behavior });
    }
    progressed();
  };
  // The page's size as the part was brought into view; only a change from it
  // moves the page again, including one already made when observing first
  // reports it, as when a hidden column shows.
  const sizeOf = () => {
    return [content, region]
      .map((part) => {
        const at = part?.getBoundingClientRect();
        return `${String(at?.width)} ${String(at?.height)}`;
      })
      .join(" ");
  };
  const readable = () => startIsReadable(element);
  const stopSettling = () => {
    window.removeEventListener("scroll", progressed, true);
    window.removeEventListener("scrollend", settled, true);
  };
  const progressed = () => {
    if (readable()) stopSettling();
  };
  const settled = () => {
    if (readable()) stopSettling();
    else show();
  };
  let size = sizeOf();
  // A new reveal may race the completion of an earlier native scroll. Keep
  // following completion until it first reaches a reading place. Later
  // navigation can then scroll to its next control before its input arrives.
  show();
  const resized = new ResizeObserver(() => {
    const now = sizeOf();
    if (now === size) return;
    size = now;
    show();
  });
  resized.observe(content);
  if (region) resized.observe(region);
  // Focus elsewhere on the Board (as when Inspect receives the keyboard after
  // Mark as done homed here) ends keeping: otherwise showColumnHolding keeps
  // pulling this part back and the new focus can stay clipped in a hidden
  // column. Focus returned to banner chrome (Sessions after Close) is not a
  // Board move; keep following layout through covering→Close so the reading
  // place lands. Pointer and keys inside the Side panel (including Close) are
  // likewise not the developer's Board move.
  const inSidePanel = (target: EventTarget | null) =>
    target instanceof Element && target.closest(".side-panel") !== null;
  const onBoard = (target: EventTarget | null) =>
    target instanceof Element &&
    target.closest(".board-scroll, .roster-scroll") !== null;
  let stopOwn = () => {};
  const stopKeeping = () => {
    stopSettling();
    resized.disconnect();
    window.removeEventListener("focusin", focusMoved, true);
  };
  const end = () => {
    stopOwn();
    stopKeeping();
  };
  const focusMoved = (event: FocusEvent) => {
    const next = event.target;
    if (next instanceof Node && element.contains(next)) return;
    if (inSidePanel(next) || !onBoard(next)) return;
    end();
  };
  window.addEventListener("focusin", focusMoved, true);
  stopOwn = untilOwnMove(
    stopKeeping,
    (event) => inSidePanel(event.target) || except?.(event) === true,
  );
  return end;
}

// Calls `moved` once the developer scrolls, points, or types, unless the
// returned stop is called first.
export function untilOwnMove(
  moved: (event: Event) => void,
  except?: (event: Event) => boolean,
): () => void {
  const stop = () => {
    for (const move of ownMoves) {
      window.removeEventListener(move, heard, true);
    }
  };
  const heard = (event: Event) => {
    if (except?.(event) === true) return;
    stop();
    moved(event);
  };
  for (const move of ownMoves) {
    window.addEventListener(move, heard, true);
  }
  return stop;
}
