// What a card shows beside its recorded agent's name, mode, and host.

import type { Locator } from "@playwright/test";
import { expect } from "./dashboardTest.ts";

// The approved portrait beside a card's recorded agent name: the tile of its
// atlas that the fixed agent rotation assigns to that name (six to an atlas,
// three columns by two rows, each tile's center square shown).
export async function expectPortrait(
  card: Locator,
  agent: string,
  { atlas, position }: { atlas: number; position: string },
) {
  const group = card.locator(".owner-agent");
  await expect(group).toHaveText(agent);
  const portrait = group.locator(".agent-portrait");
  await expect(portrait).toBeVisible();
  await expect(portrait).toHaveAttribute("aria-hidden", "true");
  await expect(portrait).toHaveCSS(
    "background-image",
    new RegExp(`/agent-avatars/atlas-${atlas}\\.webp"\\)$`),
  );
  await expect(portrait).toHaveCSS("background-position", position);
  const [image] = await backgroundImages(portrait);
  await expectServed(card, image ?? "", "image/webp");
  // Beside the name: the portrait ends where the name begins, on its line.
  await expectStartsGroup(portrait, group);
  await expectEnlargedSharply(portrait, atlas, position);
}

// Hovering shows the portrait larger from the high-resolution atlas, at the
// same tile. Neither the portrait nor its enlarged view is scaled up, so the
// browser paints the enlarged view at its size instead of stretching the
// small portrait's pixels.
async function expectEnlargedSharply(
  portrait: Locator,
  atlas: number,
  position: string,
) {
  await portrait.hover();
  // The gesture is incidental to the atlas/geometry proof. Let the browser
  // finish its real animations, then observe their unchanged final state.
  await portrait.evaluate((element) => {
    for (const animation of element.getAnimations({ subtree: true })) {
      animation.finish();
    }
  });
  const fileName = (url: string) => new URL(url).pathname.split("/").pop();
  await expect
    .poll(async () => {
      const { layers, position, scale, portraitScale } =
        await enlargedView(portrait);
      return { layers: layers.map(fileName), position, scale, portraitScale };
    })
    .toEqual({
      layers: [`atlas-${atlas}-large.webp`, `atlas-${atlas}.webp`],
      position: `${position}, ${position}`,
      scale: 1,
      portraitScale: 1,
    });
  const [large] = (await enlargedView(portrait)).layers;
  await expectServed(portrait, large ?? "", "image/webp");
  await portrait.page().mouse.move(0, 0);
}

// The local mark beside a card's recorded mode or host label: a decorative
// image, served, at the start of the group holding exactly that label, and
// clear of the agent portrait.
export async function expectMark(
  card: Locator,
  kind: "mode" | "host",
  label: string,
  file: string,
) {
  const group = card.locator(`.owner-${kind}`);
  await expect(group).toHaveText(label);
  const mark = group.locator("img.owner-mark");
  await expect(mark).toHaveCount(1);
  await expect(mark).toBeVisible();
  await expect(mark).toHaveAttribute("alt", "");
  await expect(mark).toHaveAttribute("src", new RegExp(`/${file}$`));
  await expect.poll(() => loadedWidth(mark)).toBeGreaterThan(0);
  const source = await mark.evaluate(
    (image) => (image as HTMLImageElement).currentSrc,
  );
  await expectServed(
    card,
    source,
    file.endsWith(".svg") ? "image/svg+xml" : "image/png",
  );
  // Beside its label: the mark starts the label's group.
  const portrait = card.locator(".agent-portrait");
  await expect(portrait).toBeVisible();
  const { visualBox: markBox, otherBox: portraitBox } = await expectStartsGroup(
    mark,
    group,
    portrait,
  );
  // Never on the portrait.
  const apart =
    markBox.x >= portraitBox.x + portraitBox.width ||
    portraitBox.x >= markBox.x + markBox.width ||
    markBox.y >= portraitBox.y + portraitBox.height ||
    portraitBox.y >= markBox.y + markBox.height;
  expect(apart).toBe(true);
}

// A card's own marks, by label and asset file: its mode's, in its open
// detail, and its host's, beside the scan line's tool.
export type OwnerMarks = readonly [
  mode: string,
  modeFile: string,
  host: string,
  hostFile: string,
];

export async function expectOwnerMarks(
  card: Locator,
  [mode, modeFile, host, hostFile]: OwnerMarks,
) {
  await expectMark(
    card.locator(".story-card-owner"),
    "host",
    host,
    `tool-avatars/${hostFile}`,
  );
  await expectMark(card, "mode", mode, `mode-icons/${modeFile}`);
}

// The enlarged view drawn over a portrait (its ::after): whether it shows,
// its image layers (top first) and their tile positions, its outer width, its
// outer left edge relative to the portrait's, and the scale applied to it and
// to the portrait itself.
export async function enlargedView(portrait: Locator) {
  const view = await portrait.evaluate((element) => {
    const own = getComputedStyle(element);
    const view = getComputedStyle(element, "::after");
    return {
      shown: view.opacity === "1",
      position: view.backgroundPosition,
      width: parseFloat(view.width),
      left: parseFloat(view.left) + parseFloat(own.borderLeftWidth),
      scale: new DOMMatrix(view.transform).a,
      portraitScale: new DOMMatrix(own.transform).a,
    };
  });
  return { ...view, layers: await backgroundImages(portrait, "::after") };
}

// The image URLs of a visual's (or its pseudo-element's) computed background
// layers, top layer first.
function backgroundImages(visual: Locator, pseudo: string | null = null) {
  return visual.evaluate(
    (element, pseudo) =>
      [
        ...getComputedStyle(element, pseudo).backgroundImage.matchAll(
          /url\("(.*?)"\)/g,
        ),
      ].map((match) => match[1] ?? ""),
    pseudo,
  );
}

// The width of an image shown, once it has loaded; 0 until then. Read its
// currentSrc only after this: until the image loads Chromium reports "",
// which a request would resolve to the page itself.
export function loadedWidth(image: Locator): Promise<number> {
  return image.evaluate((element: HTMLImageElement) =>
    element.complete ? element.naturalWidth : 0,
  );
}

// The image behind a mark or portrait is actually served, as its type.
export async function expectServed(
  card: Locator,
  url: string,
  contentType: string,
) {
  const served = await card.page().request.get(url);
  expect(served.ok()).toBe(true);
  expect(served.headers()["content-type"]).toContain(contentType);
}

// A visual sits at the start of the group holding its label, narrower than the
// group, so the label follows it on the same line. Returns the visual's box
// and the `other` part's (the group by default), both read in the same frame
// as the group's, so a reveal still scrolling the card moves them alike.
async function expectStartsGroup(
  visual: Locator,
  group: Locator,
  other: Locator = group,
) {
  const parts = await Promise.all([
    group.elementHandle(),
    other.elementHandle(),
  ]);
  const { visualBox, groupBox, otherBox } = await visual.evaluate(
    (element, [groupElement, otherElement]) => {
      const box = (part: Element) => {
        const { x, y, width, height } = part.getBoundingClientRect();
        return { x, y, width, height };
      };
      return {
        visualBox: box(element),
        groupBox: box(groupElement),
        otherBox: box(otherElement),
      };
    },
    parts,
  );
  expect(visualBox.x).toBeCloseTo(groupBox.x, 0);
  expect(visualBox.width).toBeLessThan(groupBox.width);
  return { visualBox, otherBox };
}
