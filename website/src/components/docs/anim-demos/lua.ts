// Live previews for src/content/docs/lua/animation.mdx, one per code block that animates something,
// used there as <AnimPreview demo="lua/<name>">. Each runs the block's calls with the real GSAP / Motion.
// BUI's kit widgets (sliders, progress bars, frames) are drawn as Blender-looking boxes, and the widget
// is a plain object whose `value` / `factor` property redraws it, so GSAP and Motion animate it just
// as `gsap.to(volume, {value = 80})` animates the node in BUI.
import { el, type Demo, type Libs } from "./dom";

type Widget = Record<string, number>;

const BG = "#0e0e12";
const MUTED = "#a9a69e";
const W = 560;

/** The dark stage: a column with room for a few widgets. */
const stage = (root: HTMLElement, height: number) =>
  el(root, { width: W, height, background: BG, color: "#f4f1ea", boxSizing: "border-box", padding: "24px 36px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 10, fontFamily: "system-ui, sans-serif" });

/** A small line naming what the next widget runs, in the code's own words. */
const note = (parent: HTMLElement, text: string) =>
  el(parent, { color: MUTED, fontSize: 12, fontFamily: "ui-monospace, monospace", marginTop: 4 }, text);

/**
 * A kit slider or progress bar: a #545454 field with a #4772b3 fill. `key` is the property the
 * snippet animates (`value` or `factor`), `max` the end of its range; the number is drawn by `fmt`.
 */
function field(parent: HTMLElement, label: string, key: string, start: number, max: number, fmt: (v: number) => string): Widget {
  const box = el(parent, { position: "relative", height: 24, borderRadius: 4, background: "#545454", overflow: "hidden", color: "#e6e6e6", fontSize: 13, flexShrink: 0 });
  const fill = el(box, { position: "absolute", left: 0, top: 0, bottom: 0, background: "#4772b3" });
  const text = el(box, { position: "absolute", inset: 0, display: "flex", justifyContent: label ? "space-between" : "center", alignItems: "center", padding: "0 10px" });
  if (label) el(text, {}, label);
  const num = el(text, { fontVariantNumeric: "tabular-nums" });
  let v = 0;
  const w: Widget = {};
  Object.defineProperty(w, key, {
    get: () => v,
    set: (x: number) => {
      v = x;
      fill.style.width = `${Math.min(Math.max(x / max, 0), 1) * 100}%`;
      num.textContent = fmt(x);
    },
  });
  w[key] = start;
  return w;
}

const slider = (parent: HTMLElement, label: string, value: number) => field(parent, label, "value", value, 100, (v) => v.toFixed(0));
const progress = (parent: HTMLElement, key: string, start: number) => field(parent, "", key, start, 1, (v) => `${Math.round(v * 100)}%`);

/** A swatch whose `backgroundColor` stands for the node's `color`. */
const swatch = (parent: HTMLElement, color: string) =>
  el(parent, { width: 120, height: 48, borderRadius: 4, background: color, border: "1px solid #2a2a2a" });

/** BUI's stderr / print output, as lines under the widgets. */
function printer(parent: HTMLElement) {
  const box = el(parent, { minHeight: 20, color: "#2ad4a0", fontSize: 13, fontFamily: "ui-monospace, monospace", whiteSpace: "pre" });
  return (line: string) => el(box, {}, line);
}

/**
 * The usual shape of a preview: `build` runs inside a gsap.context (so every GSAP tween is reverted)
 * and returns the Motion controls it started, which are stopped.
 */
const demo = (height: number, build: (page: HTMLElement, libs: Libs) => { stop: () => void }[] | void): Demo => ({
  width: W,
  height,
  run(root, libs) {
    let controls: { stop: () => void }[] = [];
    const ctx = libs.gsap.context(() => {
      controls = build(stage(root, height), libs) ?? [];
    }, root);
    return () => {
      controls.forEach((c) => c.stop());
      ctx.revert();
    };
  },
});

export const demos: Record<string, Demo> = {
  // anim_first.lua
  first: demo(200, (page, { gsap, motion }) => {
    const volume = slider(page, "Volume", 10);
    const bar = progress(page, "factor", 0);
    gsap.to(volume, { value: 80, duration: 0.4, ease: "power2.out" });
    return [motion.animate(bar, { factor: 1 }, { type: "spring", stiffness: 300, damping: 20 })];
  }),

  // Keyframes: a list of values. BUI's one ease spans the whole list, so GSAP's keyframes get
  // easeEach "none" under the tween's power1.out.
  keyframes: demo(200, (page, { gsap, motion }) => {
    note(page, "slider: value = {0, 100, 40}");
    const slider_ = slider(page, "Slider", 0);
    note(page, 'swatch: color = {"#ff0000", "#00ff00", "#0000ff"}');
    const sw = swatch(page, "#ff0000");
    gsap.to(sw, { keyframes: { backgroundColor: ["#ff0000", "#00ff00", "#0000ff"], easeEach: "none" }, ease: "power1.out", duration: 2 });
    return [motion.animate(slider_, { value: [0, 100, 40] }, { duration: 1 })];
  }),

  // times and one ease per segment
  times: demo(160, (page, { motion }) => {
    const s = slider(page, "Slider", 0);
    return [motion.animate(s, { value: [0, 100, 0] }, { duration: 1, times: [0, 0.2, 1], ease: ["easeOut", "easeIn"] })];
  }),

  // gsap.to with repeat_ = 1 and yoyo
  to: demo(160, (page, { gsap }) => {
    const volume = slider(page, "Volume", 10);
    gsap.to(volume, { value: 80, duration: 0.6, ease: "power2.out", repeat: 1, yoyo: true });
  }),

  // gsap.from: fills up to its current factor (0.75 here)
  from: demo(160, (page, { gsap }) => {
    const bar = progress(page, "factor", 0.75);
    gsap.from(bar, { factor: 0, duration: 1 });
  }),

  // gsap.fromTo on a frame's background
  fromTo: demo(200, (page, { gsap }) => {
    const frame = el(page, { height: 110, borderRadius: 6, background: "#202020", border: "1px solid #2a2a2a", color: "#e6e6e6", fontSize: 13, padding: 14, boxSizing: "border-box" }, "Frame");
    gsap.fromTo(frame, { backgroundColor: "#202020" }, { backgroundColor: "#4772b3", duration: 0.3 });
  }),

  // Many targets, with a stagger (the two lines on two rows of a, b, c)
  stagger: demo(280, (page, { gsap }) => {
    note(page, "stagger = 0.1");
    const one = ["a", "b", "c"].map((n) => slider(page, n, 0));
    note(page, 'stagger = {each = 0.1, from = "center"}');
    const two = ["a", "b", "c"].map((n) => slider(page, n, 0));
    gsap.to(one, { value: 100, duration: 1, stagger: 0.1 });
    gsap.to(two, { value: 100, stagger: { each: 0.1, from: "center" } });
  }),

  // Callbacks: onUpdate writes the label, onComplete prints
  callbacks: demo(200, (page, { gsap }) => {
    const volume = slider(page, "Volume", 10);
    const label = el(page, { color: "#e6e6e6", fontSize: 22, fontWeight: 700, fontVariantNumeric: "tabular-nums" }, "10");
    const print = printer(page);
    gsap.to(volume, {
      value: 100,
      duration: 1,
      onUpdate: () => {
        label.textContent = volume.value.toFixed(0);
      },
      onComplete: () => print("done"),
    });
  }),

  // A 4 x 4 grid stagger from the center
  grid: demo(300, (page, { gsap }) => {
    const grid = el(page, { display: "grid", gridTemplateColumns: "repeat(4, 52px)", gap: 8, alignSelf: "center" });
    const cells = Array.from({ length: 16 }, () => {
      const cell = el(grid, { position: "relative", width: 52, height: 52, borderRadius: 4, background: "#545454", overflow: "hidden" });
      const fill = el(cell, { position: "absolute", left: 0, right: 0, bottom: 0, height: 0, background: "#4772b3" });
      let v = 0;
      return {
        get value() {
          return v;
        },
        set value(x: number) {
          v = x;
          fill.style.height = `${x * 100}%`;
        },
      };
    });
    gsap.to(cells, { value: 1, stagger: { amount: 0.6, grid: [4, 4], from: "center" } });
  }),

  // tl:to chained, with "<0.2" and a label
  chain: demo(200, (page, { gsap }) => {
    const [a, b, c] = ["a", "b", "c"].map((n) => slider(page, n, 0));
    gsap.timeline().to(a, { value: 100 }).to(b, { value: 100 }, "<0.2").addLabel("mid").to(c, { value: 50 }, "mid+=0.25");
  }),

  // tl:add of a timeline you already have
  add: demo(160, (page, { gsap }) => {
    const [a, b] = ["a", "b"].map((n) => slider(page, n, 0));
    const intro = gsap.timeline().to(a, { value: 100 });
    gsap.timeline().add(intro).to(b, { value: 100 });
  }),

  // Controls: pause, jump half way (50), then play twice as fast and print
  controls: demo(200, (page, { gsap }) => {
    const volume = slider(page, "Volume", 10);
    const print = printer(page);
    const t = gsap.to(volume, { value: 90, duration: 1, ease: "none" });
    t.pause();
    t.progress(0.5);
    t.timeScale(2).play();
    print(`${t.duration().toFixed(1)}\t${t.isActive()}`);
  }),

  // motion.animate: the three lines, each on its own widgets (in BUI the third takes the slider over
  // from the second)
  animate: demo(340, (page, { motion }) => {
    note(page, 'items: delay = motion.stagger(0.25, {from = "last"})');
    const items = [0, 1, 2, 3].map(() => field(page, "", "value", 0, 1, (v) => v.toFixed(2)));
    note(page, "slider: value = {0, 100, 40}, times = {0, 0.3, 1}");
    const keyed = slider(page, "Slider", 0);
    note(page, "slider: value = 75, spring");
    const sprung = slider(page, "Slider", 0);
    return [
      motion.animate(items, { value: 1 }, { duration: 1, ease: "linear", delay: motion.stagger(0.25, { from: "last" }) }),
      motion.animate(keyed, { value: [0, 100, 40] }, { duration: 1, times: [0, 0.3, 1] }),
      motion.animate(sprung, { value: 75 }, { type: "spring", bounce: 0.25, visualDuration: 0.5 }),
    ];
  }),

  // Springs. GSAP has no spring, so the gsap.to line runs on Motion's spring with the same stiffness,
  // damping and mass 1 (BUI solves the same damped spring for both).
  springs: demo(200, (page, { motion }) => {
    const volume = slider(page, "Volume", 10);
    const bar = progress(page, "factor", 0);
    return [
      motion.animate(volume, { value: 75 }, { type: "spring", stiffness: 300, damping: 20, mass: 1 }),
      motion.animate(bar, { factor: 1 }, { type: "spring", duration: 0.6, bounce: 0.4 }),
    ];
  }),

  // Inertia from 20 with velocity 200: it heads for 180, and springs back at max = 100
  inertia: demo(160, (page, { motion }) => {
    const s = slider(page, "Slider", 20);
    return [motion.animate(s, { value: 0 }, { type: "inertia", velocity: 200, min: 0, max: 100 })];
  }),

  // gsap.registerEase with a cubic bezier (Motion's cubicBezier makes GSAP's ease function)
  registerEase: demo(160, (page, { gsap, motion }) => {
    gsap.registerEase("snappy", motion.cubicBezier(0.2, 0.8, 0.4, 1));
    const volume = slider(page, "Volume", 10);
    gsap.to(volume, { value: 100, ease: "snappy" });
  }),
};
