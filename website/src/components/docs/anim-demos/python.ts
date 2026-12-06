// Live previews for src/content/docs/python/animation.mdx, one per code block that animates something,
// used there as <AnimPreview demo="python/<name>">. Each runs the block's calls with the real GSAP / Motion.
// The Python widgets are drawn as Blender-looking boxes whose `value` (or `factor`) is a plain JS property,
// so gsap and motion animate the same names the Python code does.
import { el, type Demo, type Libs } from "./dom";

const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "ui-monospace, 'SF Mono', Consolas, monospace";

/** Something a demo started: a gsap tween or a Motion control. */
type Stoppable = { stop(): void };

/**
 * A demo on a dark stage, laid out as a column. `body` builds into `page`; every gsap call it makes is
 * reverted on stop, and every Motion control passed to `keep` is stopped.
 */
function demo(width: number, height: number, body: (page: HTMLDivElement, libs: Libs, keep: (c: Stoppable) => void) => void): Demo {
  return {
    width,
    height,
    run(root, libs) {
      const stops: Stoppable[] = [];
      const ctx = libs.gsap.context(() => {
        const page = el(root, { width, height, background: "#0e0e12", color: "#f4f1ea", fontFamily: FONT, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, padding: "0 40px", boxSizing: "border-box" });
        body(page, libs, (c) => stops.push(c));
      }, root);
      return () => {
        stops.forEach((c) => c.stop());
        ctx.revert();
      };
    },
  };
}

/** A row: the Python name of what it holds (muted, monospace), then the widget. */
function row(parent: HTMLElement, name: string, nameWidth = 90): HTMLDivElement {
  const r = el(parent, { display: "flex", alignItems: "center", gap: 12 });
  el(r, { width: nameWidth, flex: "none", color: "#a9a69e", fontFamily: MONO, fontSize: 13, whiteSpace: "nowrap" }, name);
  return r;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** A Blender number slider; its `value` draws the fill and the number. */
function slider(parent: HTMLElement, label: string, value: number, { min = 0, max = 1, digits = 2, width = 340 } = {}) {
  const box = el(parent, { position: "relative", width, height: 26, borderRadius: 4, background: "#545454", overflow: "hidden", color: "#e6e6e6", fontSize: 14, lineHeight: "26px" });
  const fill = el(box, { position: "absolute", left: 0, top: 0, bottom: 0, background: "#4772b3" });
  el(box, { position: "absolute", left: 10 }, label);
  const num = el(box, { position: "absolute", right: 10, fontVariantNumeric: "tabular-nums" });
  let v = value;
  const draw = () => {
    fill.style.width = `${clamp01((v - min) / (max - min)) * 100}%`;
    num.textContent = v.toFixed(digits);
  };
  draw();
  return {
    get value() {
      return v;
    },
    set value(x: number) {
      v = x;
      draw();
    },
  };
}

/** A Blender progress bar; its `factor` (0 to 1) draws the fill and the percentage. */
function progress(parent: HTMLElement, factor: number, width = 340) {
  const box = el(parent, { position: "relative", width, height: 22, borderRadius: 4, background: "#545454", overflow: "hidden", color: "#e6e6e6", fontSize: 13, lineHeight: "22px", textAlign: "center" });
  const fill = el(box, { position: "absolute", left: 0, top: 0, bottom: 0, background: "#4772b3" });
  const text = el(box, { position: "relative" });
  let f = factor;
  const draw = () => {
    fill.style.width = `${clamp01(f) * 100}%`;
    text.textContent = `${Math.round(f * 100)}%`;
  };
  draw();
  return {
    get factor() {
      return f;
    },
    set factor(x: number) {
      f = x;
      draw();
    },
  };
}

/** A color swatch, animated through its backgroundColor. */
const swatch = (parent: HTMLElement, color: string) => el(parent, { width: 120, height: 26, borderRadius: 4, background: color, border: "1px solid #3a3a3a" });

/** A console: `print(...)` appends a line (or, with `replace`, rewrites the last one, for prints every frame). */
function console_(parent: HTMLElement, lines = 3) {
  const box = el(parent, { height: lines * 20 + 16, padding: "8px 12px", boxSizing: "border-box", background: "#17171d", borderRadius: 6, fontFamily: MONO, fontSize: 13, lineHeight: "20px", color: "#2ad4a0", overflow: "hidden" });
  return (text: string, replace = false) => {
    if (replace && box.lastChild) box.lastChild.textContent = text;
    else el(box, {}, text);
    while (box.childElementCount > lines) box.firstChild!.remove();
  };
}

/** A value through keyframes at progress p: linear between evenly spaced keys (BUI's tween ease runs on p). */
function keyed(keys: number[], p: number) {
  const f = clamp01(p) * (keys.length - 1);
  const i = Math.min(Math.floor(f), keys.length - 2);
  return keys[i] + (keys[i + 1] - keys[i]) * (f - i);
}

/** Python's repr of a float, short: 1.0, 0.53. */
const py = (v: number) => (Number.isInteger(v) ? v.toFixed(1) : String(Math.round(v * 100) / 100));

export const demos: Record<string, Demo> = {
  widget: demo(560, 180, (page, { gsap, motion }, keep) => {
    const volume = slider(row(page, "volume"), "Volume", 10, { min: 0, max: 100, digits: 0 });
    const bar = progress(row(page, "bar"), 0);
    gsap.to(volume, { value: 80, duration: 0.4, ease: "power2.out" });
    keep(motion.animate(bar, { factor: 1 }, { type: "spring", stiffness: 300, damping: 20 }));
  }),

  "component-props": demo(560, 140, (page, { motion }, keep) => {
    // initial={"value": 0}, animate={"value": 0.8}: a value tween with Motion's defaults
    const s = slider(row(page, "NumberSlider"), "Volume", 0);
    keep(motion.animate(s, { value: 0.8 }));
  }),

  object: demo(560, 200, (page, { gsap }) => {
    const sw = swatch(row(page, "state.tint"), "rgb(0, 0, 0)");
    const out = console_(page, 2);
    const state = { x: 0, tint: "rgb(0, 0, 0)" };
    out("");
    gsap.to(state, {
      x: 100,
      tint: "#f80",
      duration: 1,
      onUpdate: () => {
        sw.style.background = state.tint;
        const [r, g, b] = gsap.utils.splitColor(state.tint).map((c: number) => c / 255);
        out(`${py(state.x)} (${py(r)}, ${py(g)}, ${py(b)}, 1.0)`, true);
      },
    });
  }),

  "gsap-overview": demo(680, 330, (page, { gsap }) => {
    const cols = el(page, { display: "flex", gap: 36 });
    const left = el(cols, { display: "flex", flexDirection: "column", gap: 10 });
    const right = el(cols, { display: "flex", flexDirection: "column", gap: 10 });
    const rows = [64, 40, 82, 55].map((v, i) => slider(row(left, i ? "" : "rows"), `Row ${i + 1}`, v / 100, { width: 200 }));
    const sw = swatch(row(right, "swatch"), "#000");
    const a = slider(row(right, "a"), "A", 0, { width: 150 });
    const b = slider(row(right, "b"), "B", 0, { width: 150 });
    const count = el(row(right, "label_state"), { fontSize: 14, color: "#e6e6e6" }, "count = 7");
    const label = { count: 7 };
    const out = console_(page, 3);

    gsap.from(rows, { value: 0, stagger: 0.05 });
    gsap.fromTo(sw, { backgroundColor: "#000" }, { backgroundColor: "#f80", duration: 1 });
    gsap.set(label, { count: 0, onComplete: () => (count.textContent = `count = ${label.count}`) });

    const tl = gsap.timeline({ repeat: 1, yoyo: true, defaults: { duration: 0.5 } });
    tl.to(a, { value: 1 }).to(b, { value: 1 }, "<").addLabel("mid").call(() => out("halfway"), [], "mid");

    const state = { x: 0 };
    const t = gsap.to(state, { x: 100, onUpdate: () => out(String(state.x)) });
    t.pause();
    t.progress(0.5);
    t.timeScale(2);
    t.reverse();
    t.kill();
  }),

  to: demo(560, 120, (page, { gsap }) => {
    const volume = slider(row(page, "volume"), "Volume", 10, { min: 0, max: 100, digits: 0 });
    gsap.to(volume, { value: 80, duration: 0.4, ease: "power2.out" });
  }),

  from: demo(560, 120, (page, { gsap }) => {
    const card = slider(row(page, "card"), "Card", 72, { min: 0, max: 100, digits: 0 });
    gsap.from(card, { value: 0, duration: 0.6 });
  }),

  "from-to": demo(560, 120, (page, { gsap }) => {
    const sw = swatch(row(page, "swatch"), "#000");
    gsap.fromTo(sw, { backgroundColor: "#000" }, { backgroundColor: "#f80", duration: 1 });
  }),

  timeline: demo(560, 160, (page, { gsap }) => {
    const a = slider(row(page, "a"), "A", 0);
    const b = slider(row(page, "b"), "B", 0);
    const tl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { duration: 0.5, ease: "sine.inOut" } });
    tl.to(a, { value: 1 }).to(b, { value: 1 });
  }),

  "timeline-with": demo(560, 160, (page, { gsap }) => {
    const a = slider(row(page, "a"), "A", 0);
    const b = slider(row(page, "b"), "B", 0);
    // inside `with`, each call goes on the end of the timeline, without the timeline's defaults
    gsap.timeline().to(a, { value: 1, duration: 0.5 }).to(b, { value: 1, duration: 0.5 });
  }),

  "quick-to": demo(560, 180, (page, { gsap }) => {
    const knob = slider(row(page, "knob"), "Knob", 0, { min: 0, max: 100, digits: 0 });
    const out = console_(page, 2);
    const follow = gsap.quickTo(knob, "value", { duration: 0.3, ease: "power3.out" });
    out("follow(40)");
    follow(40);
    // a moment later, so the takeover shows (in the snippet both calls are made at once)
    gsap.delayedCall(0.15, () => {
      out("follow(75)");
      follow(75);
    });
  }),

  "register-ease": demo(560, 120, (page, { gsap, motion }) => {
    // "M0,0 C0.1,0.9 0.2,1 1,1" is one cubic bezier: the same curve as cubic-bezier(0.1, 0.9, 0.2, 1)
    gsap.registerEase("snap", motion.cubicBezier(0.1, 0.9, 0.2, 1));
    const volume = slider(row(page, "volume"), "Volume", 10, { min: 0, max: 100, digits: 0 });
    gsap.to(volume, { value: 50, ease: "snap" });
  }),

  keyframes: demo(600, 190, (page, { gsap }) => {
    const opts = { min: 0, max: 100, digits: 0 };
    const kf = (target: { value: number }, keys: number[]) => {
      const p = { t: 0 };
      gsap.to(p, { t: 1, duration: 1, onUpdate: () => (target.value = keyed(keys, p.t)) });
    };
    // one meter per line, so each shows (on one meter the last call would take over)
    const m1 = slider(row(page, "[0, 100, 40]", 130), "Meter", 0, opts);
    const m2 = slider(row(page, "[None, 100, 0]", 130), "Meter", 30, opts);
    const m3 = slider(row(page, '"+=10"', 130), "Meter", 30, opts);
    kf(m1, [0, 100, 40]);
    kf(m2, [m2.value, 100, 0]);
    gsap.to(m3, { value: "+=10" });
  }),

  stagger: demo(640, 260, (page, { gsap }) => {
    const cols = el(page, { display: "flex", gap: 40, alignItems: "center" });
    const left = el(cols, { display: "flex", flexDirection: "column", gap: 8 });
    el(left, { color: "#a9a69e", fontFamily: MONO, fontSize: 13 }, "rows");
    const rows = Array.from({ length: 6 }, (_, i) => slider(left, `Row ${i + 1}`, 0, { width: 260 }));
    const right = el(cols, { display: "flex", flexDirection: "column", gap: 8 });
    el(right, { color: "#a9a69e", fontFamily: MONO, fontSize: 13 }, "cells");
    const grid = el(right, { display: "grid", gridTemplateColumns: "repeat(4, 38px)", gap: 6 });
    const cells = Array.from({ length: 16 }, () => {
      const box = el(grid, { position: "relative", width: 38, height: 38, borderRadius: 4, background: "#545454", overflow: "hidden" });
      const fill = el(box, { position: "absolute", left: 0, right: 0, bottom: 0, height: 0, background: "#4772b3" });
      let v = 0;
      return {
        get value() {
          return v;
        },
        set value(x: number) {
          v = x;
          fill.style.height = `${clamp01(x) * 100}%`;
        },
      };
    });
    gsap.to(rows, { value: 1, stagger: 0.05 });
    gsap.to(cells, { value: 1, stagger: { amount: 0.6, from: "center", grid: [4, 4] } });
  }),

  positions: demo(560, 230, (page, { gsap }) => {
    const dot = (name: string, color: string) => el(el(row(page, name), { width: 360 }), { width: 26, height: 26, borderRadius: 13, background: color });
    const [a, b, c] = [dot("a", "#ff5a36"), dot("b", "#7c5cff"), dot("c", "#2ad4a0")];
    const out = console_(page, 1);
    const tl = gsap.timeline({ defaults: { duration: 1, ease: "none" } });
    tl.to(a, { x: 100 });
    tl.to(b, { x: 100 }, "<0.5");
    tl.addLabel("mid", ">");
    tl.to(c, { x: 100 }, "mid+=0.25");
    tl.call(() => out(`mid  (label_time = ${tl.labels.mid})`), [], "mid");
  }),

  "motion-overview": demo(680, 330, (page, { motion }, keep) => {
    const cols = el(page, { display: "flex", gap: 36 });
    const left = el(cols, { display: "flex", flexDirection: "column", gap: 10 });
    const right = el(cols, { display: "flex", flexDirection: "column", gap: 10 });
    const items = [1, 2, 3, 4].map((i) => slider(row(left, i > 1 ? "" : "items"), `Item ${i}`, 0, { width: 200 }));
    // one widget per line, so each shows (on one widget the spring would take over the keyframes)
    const w1 = slider(row(right, "widget"), "Keys", 0, { min: 0, max: 100, digits: 0, width: 150 });
    const w2 = slider(row(right, "widget"), "Spring", 0, { min: 0, max: 100, digits: 0, width: 150 });
    const a = slider(row(right, "a"), "A", 0, { width: 150 });
    const b = slider(row(right, "b"), "B", 0, { width: 150 });

    keep(motion.animate(items, { value: 1 }, { duration: 1, ease: "linear", delay: motion.stagger(0.25, { from: "last" }) }));
    // keyframes: BUI eases the whole pass (Motion's default with a duration: easeInOut), linear between keys
    keep(motion.animate(0, 1, { duration: 1, ease: "easeInOut", onUpdate: (p: number) => (w1.value = keyed([0, 100, 40], p)) }));
    keep(motion.animate(w2, { value: 75 }, { type: "spring", bounce: 0.25, visualDuration: 0.5 }));
    keep(
      motion.animate([
        [a, { value: 1 }, { duration: 0.5, ease: "easeInOut" }],
        [b, { value: 1 }, { duration: 0.5, ease: "easeInOut", at: "<" }],
      ]),
    );
  }),

  mount: demo(560, 120, (page, { motion }, keep) => {
    const eased = slider(row(page, "eased"), "Ease", 0, { min: 0, max: 100, digits: 0 });
    keep(motion.animate(eased, { value: 50 }, { duration: 0.6, ease: "easeInOut" }));
  }),

  controls: demo(560, 160, (page, { gsap }) => {
    const volume = slider(row(page, "volume"), "Volume", 10, { min: 0, max: 100, digits: 0 });
    const out = console_(page, 1);
    const t = gsap.to(volume, { value: 90, duration: 1, ease: "none" });
    t.pause();
    t.progress(0.5);
    out(`after progress(0.5): value is ${volume.value.toFixed(0)}`);
    t.resume().timeScale(2);
  }),

  "ease-points": demo(560, 120, (page, { gsap }) => {
    // Ease.points: straight lines through the points, x from 0 to 1
    const pts: [number, number][] = [[0, 0], [0.3, 0.8], [1, 1]];
    const bump = (x: number) => {
      const i = x < pts[1][0] ? 0 : 1;
      const [[x0, y0], [x1, y1]] = [pts[i], pts[i + 1]];
      return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    };
    const volume = slider(row(page, "volume"), "Volume", 10, { min: 0, max: 100, digits: 0 });
    gsap.to(volume, { value: 100, ease: bump });
  }),

  "qt-property": demo(560, 160, (page, { gsap }) => {
    const s = slider(row(page, "slider"), "Value", 0, { min: 0, max: 100, digits: 0 });
    const out = console_(page, 1);
    // 1000 ms, QEasingCurve.OutCubic (gsap's power2.out is cubic); finished prints "done"
    gsap.to(s, { value: 100, duration: 1, ease: "power2.out", onComplete: () => out("done") });
  }),

  "qt-variant": demo(560, 160, (page, { gsap }) => {
    const sw = swatch(row(page, "fade"), "#000");
    const out = console_(page, 1);
    out("");
    const keys = [[0, 0, 0], [255, 0, 0], [255, 255, 255]];
    const p = { t: 0 };
    gsap.to(p, {
      t: 1,
      duration: 1,
      ease: "none",
      onUpdate: () => {
        const [r, g, b] = [0, 1, 2].map((c) => Math.round(keyed(keys.map((k) => k[c]), p.t)));
        sw.style.background = `rgb(${r}, ${g}, ${b})`;
        out(`${r} ${g} ${b}`, true);
      },
    });
  }),

  "qt-sequential": demo(560, 160, (page, { gsap }) => {
    const s = slider(row(page, "slide_in"), "Slide", 0, { min: 0, max: 100, digits: 0 });
    const bar = progress(row(page, "fill_bar"), 0);
    // slide_in and fill_bar stand for two 500 ms QPropertyAnimations (Qt's default curve is Linear)
    gsap
      .timeline({ repeat: 1 })
      .to(s, { value: 100, duration: 0.5, ease: "none" })
      .to(bar, { factor: 1, duration: 0.5, ease: "none" }, "+=0.25");
  }),
};
