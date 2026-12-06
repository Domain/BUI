// Shared by the live previews on the animation pages (AnimPreview.astro): the types, and `el`, which
// makes a div the way examples/animation/_run.js does in BUI.

/** The libraries, loaded from a CDN at run time by AnimPreview.astro, so they have no types here. */
export type Libs = { gsap: any; Draggable: any; motion: any };

/**
 * One preview: the stage size in px (drawn scaled to fit), and `run`, which builds into `root` and
 * returns a function that stops everything it started (tweens, listeners, timers).
 */
export type Demo = { width: number; height: number; run: (root: HTMLElement, libs: Libs) => () => void };

type Style = Record<string, string | number>;
const unitless = new Set(["opacity", "fontWeight", "flex", "zIndex", "lineHeight", "scale"]);

/** A div with inline styles (numbers are px, as in BUI's `el`) and optional text. */
export function el(parent: HTMLElement, style: Style, text?: string): HTMLDivElement {
  const d = document.createElement("div");
  for (const [k, v] of Object.entries(style)) {
    (d.style as any)[k] = typeof v === "number" && !unitless.has(k) ? `${v}px` : String(v);
  }
  if (text !== undefined) d.textContent = text;
  parent.append(d);
  return d;
}

/** The scale a stage is drawn at: divide pointer distances by it to get the demo's own pixels. */
export const scaleOf = (node: HTMLElement, width: number) =>
  node.closest<HTMLElement>("[data-anim-stage]")!.getBoundingClientRect().width / width;
