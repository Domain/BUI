// Live previews for src/content/docs/rust/motion.mdx, one per code block that animates something,
// used there as <AnimPreview demo="rust/<name>">. Each runs the block's calls with the real GSAP / Motion:
// gsap::* as gsap.*, element props and motion::animate as Motion's animate / hover / press / inView.
import { el, scaleOf, type Demo, type Libs } from "./dom";

const INK = "#f4f1ea";
const MUTED = "#a9a69e";
const LINE = "#26262e";
const [ORANGE, VIOLET, GREEN, AMBER, BLUE] = ["#ff5a36", "#7c5cff", "#2ad4a0", "#ffb02e", "#3aa0ff"];
const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

/** What a scene's builder gets: its stage, the libraries, and timers / listeners / Motion controls that stop with it. */
type Scene = {
  page: HTMLDivElement;
  libs: Libs;
  /** Runs `fn` now and every `ms`, recording its gsap tweens for cleanup. */
  every: (ms: number, fn: () => void) => void;
  later: (ms: number, fn: () => void) => void;
  on: (node: EventTarget, type: string, fn: (e: any) => void) => void;
  /** Stops a Motion control (or runs a cancel function) when the scene stops. */
  keep: (stop: () => void) => void;
  /** A Motion control, stopped with the scene unless it finishes first. */
  play: <C extends { stop: () => void; then?: (f: () => void) => unknown }>(c: C) => C;
};

/** A preview: a dark stage of `width` x `height`, built by `build`; everything it starts stops in one place. */
function scene(width: number, height: number, build: (s: Scene) => void): Demo {
  return {
    width,
    height,
    run(root, libs) {
      const stops: (() => void)[] = [];
      const live = new Set<{ stop: () => void }>();
      const ctx = libs.gsap.context(() => {}, root);
      const s: Scene = {
        page: el(root, { position: "relative", width, height, background: "#0e0e12", color: INK, overflow: "hidden", fontSize: 14 }),
        libs,
        every(ms, fn) {
          ctx.add(fn);
          const t = setInterval(() => ctx.add(fn), ms);
          stops.push(() => clearInterval(t));
        },
        later(ms, fn) {
          const t = setTimeout(() => ctx.add(fn), ms);
          stops.push(() => clearTimeout(t));
        },
        on(node, type, fn) {
          node.addEventListener(type, fn);
          stops.push(() => node.removeEventListener(type, fn));
        },
        keep: (stop) => void stops.push(stop),
        play(c) {
          live.add(c);
          c.then?.(() => live.delete(c));
          return c;
        },
      };
      ctx.add(() => build(s));
      return () => {
        stops.forEach((f) => f());
        live.forEach((c) => c.stop());
        ctx.revert();
      };
    },
  };
}

const box = (parent: HTMLElement, color: string, style: Record<string, string | number> = {}) =>
  el(parent, { width: 56, height: 56, borderRadius: 10, background: color, ...style });
const label = (parent: HTMLElement, text: string, style: Record<string, string | number> = {}) =>
  el(parent, { position: "absolute", color: MUTED, fontSize: 13, fontFamily: MONO, whiteSpace: "pre", ...style }, text);
/** A small button in the scene, like a click handler in the Rust code. */
const button = (s: Scene, text: string, style: Record<string, string | number>, onClick: () => void) => {
  const b = el(s.page, { position: "absolute", padding: "6px 14px", borderRadius: 16, border: `1px solid ${LINE}`, background: "#17171d", color: INK, fontSize: 13, cursor: "pointer", userSelect: "none", ...style }, text);
  s.on(b, "click", onClick);
  return b;
};
/** A box on a track from `left`, with a faint marker every `step` px, so a move in px reads at a glance. */
const lane = (s: Scene, top: number, color: string, name: string, length = 320, left = 150) => {
  label(s.page, name, { left: 24, top: top + 18 });
  el(s.page, { position: "absolute", left, top: top + 28, width: length + 56, height: 1, background: LINE });
  return box(s.page, color, { position: "absolute", left, top });
};

// spring and tween defaults of element props (motion.rs): what BUI uses when a prop gives no transition
const MOVE_SPRING = { type: "spring", stiffness: 500, damping: 25 };
const SCALE_SPRING = { type: "spring", stiffness: 550, damping: 30 };
const PROP_TWEEN = { duration: 0.3, ease: [0.25, 0.1, 0.35, 1] };

export const demos: Record<string, Demo> = {
  // initial / animate / exit / whileHover / whileTap with a spring transition; the button stands for the parent
  // taking the card away (exit) and putting it back
  card: scene(560, 260, (s) => {
    const { motion } = s.libs;
    const spring = { type: "spring", stiffness: 400, damping: 30 };
    let card: HTMLDivElement | undefined;
    const show = () => {
      const c = el(s.page, { position: "absolute", left: 180, top: 90, width: 200, padding: 16, borderRadius: 12, background: "#27272a", boxSizing: "border-box", cursor: "pointer", fontWeight: 600 }, "Card title");
      s.play(motion.animate(c, { opacity: [0, 1], y: [20, 0] }, spring));
      s.keep(
        motion.hover(c, () => {
          s.play(motion.animate(c, { scale: 1.03 }, spring));
          return () => s.play(motion.animate(c, { scale: 1 }, spring));
        }),
      );
      s.keep(
        motion.press(c, () => {
          s.play(motion.animate(c, { scale: 0.97 }, spring));
          return () => s.play(motion.animate(c, { scale: 1.03 }, spring));
        }),
      );
      card = c;
    };
    const hide = () => {
      const c = card!;
      card = undefined;
      s.play(motion.animate(c, { opacity: 0, scale: 0.95 }, spring)).then(() => c.remove());
    };
    show();
    label(s.page, "hover and press the card", { left: 24, top: 20 });
    button(s, "remove / add", { right: 24, top: 14 }, () => (card ? hide() : show()));
  }),

  // the object on its own, run as a gsap::to
  vars: scene(560, 160, (s) => {
    const b = lane(s, 52, ORANGE, "x: 100", 100, 200);
    s.every(2200, () => s.libs.gsap.fromTo(b, { x: 0, opacity: 1 }, { x: 100, opacity: 0.5, duration: 1, ease: "power2.out" }));
  }),

  // per-property: x springs (stiffness 300), opacity takes the default 0.3 s tween
  "per-property": scene(560, 160, (s) => {
    const b = lane(s, 52, VIOLET, "x: 100", 100, 200);
    s.every(2000, () => {
      s.libs.gsap.set(b, { x: 0, opacity: 0 });
      // BUI's tween given a duration eases with easeInOut
      s.play(s.libs.motion.animate(b, { x: 100, opacity: 1 }, { default: { duration: 0.3, ease: "easeInOut" }, x: { type: "spring", stiffness: 300 } }));
    });
  }),

  "on-complete": scene(560, 200, (s) => {
    const toast = el(s.page, { position: "absolute", left: 190, top: 50, width: 180, padding: "12px 0", borderRadius: 10, background: "#17171d", border: `1px solid ${LINE}`, textAlign: "center" }, "Saved");
    toast.id = "toast";
    const out = label(s.page, "", { left: 190, top: 130, color: GREEN });
    s.every(2400, () => {
      s.libs.gsap.set(toast, { opacity: 1 });
      out.textContent = "";
      s.later(900, () => s.libs.gsap.to(toast, { opacity: 0, duration: 0.3, onComplete: () => (out.textContent = "> gone") }));
    });
  }),

  // the two Vars, run: the first as a tween (borderRadius by key), the second as a spring
  "vars-builder": scene(560, 220, (s) => {
    const { gsap, motion } = s.libs;
    const a = lane(s, 40, ORANGE, "v", 200);
    const b = lane(s, 130, GREEN, "s", 200);
    gsap.set(a, { borderRadius: 0 });
    const out = label(s.page, "", { left: 150, top: 100, color: GREEN });
    s.every(2400, () => {
      out.textContent = "";
      gsap.fromTo(a, { x: 0, opacity: 1, borderRadius: "0px" }, { x: 200, opacity: 0.5, borderRadius: "12px", duration: 0.6, ease: "power2.out", onComplete: () => (out.textContent = "> done") });
      gsap.set(b, { scale: 1 });
      s.play(motion.animate(b, { scale: 1.2 }, { type: "spring", stiffness: 300, damping: 20 }));
    });
  }),

  // the four transitions, each moving a box 300 px (inertia ignores the target and travels by its velocity)
  kinds: scene(640, 300, (s) => {
    const { gsap, motion } = s.libs;
    const rows = [
      ["curve", ORANGE],
      ["spring", VIOLET],
      ["by feel", GREEN],
      ["inertia", AMBER],
    ].map(([name, color], i) => lane(s, 18 + i * 70, color, name, 300, 130));
    s.every(2600, () => {
      gsap.set(rows, { x: 0 });
      gsap.to(rows[0], { x: 300, duration: 0.4, ease: "power2.out" });
      s.play(motion.animate(rows[1], { x: 300 }, { type: "spring", stiffness: 300, damping: 20, mass: 1 }));
      s.play(motion.animate(rows[2], { x: 300 }, { type: "spring", duration: 0.5, bounce: 0.25 }));
      s.play(motion.animate(rows[3], { x: 300 }, { type: "inertia", velocity: 400 }));
    });
  }),

  // keyframes placed by times, one ease per segment
  keyframes: scene(560, 160, (s) => {
    const { gsap, motion } = s.libs;
    const b = lane(s, 52, BLUE, "x: [0, 100, 0]", 100, 220);
    s.every(2600, () => {
      gsap.set(b, { x: 0 });
      s.play(motion.animate(b, { x: [0, 100, 0] }, { duration: 2, times: [0, 0.2, 1], ease: [gsap.parseEase("power2.out"), gsap.parseEase("sine.inOut")] }));
    });
  }),

  // a cubic Bézier registered as "wobble", then used by name (GSAP's default 0.5 s)
  "ease-register": scene(560, 160, (s) => {
    const { gsap, motion } = s.libs;
    const wobble = motion.cubicBezier(0.2, 0.8, 0.4, 1);
    const card = lane(s, 52, ORANGE, 'ease: "wobble"', 100, 220);
    card.id = "card";
    s.every(1800, () => gsap.fromTo(card, { x: 0 }, { x: 100, ease: wobble }));
  }),

  // variants picked by self.wide, which flips on a timer here
  variants: scene(560, 160, (s) => {
    const bar = el(s.page, { position: "absolute", left: 200, top: 75, width: 20, height: 10, background: ORANGE });
    bar.id = "bar";
    const state = label(s.page, "", { left: 200, top: 40 });
    let wide = false;
    state.textContent = 'self.wide = false  -> "small"';
    s.every(1600, () => {
      wide = !wide;
      state.textContent = `self.wide = ${wide}  -> "${wide ? "big" : "small"}"`;
      // a tween given a duration eases with easeInOut in BUI
      s.play(s.libs.motion.animate(bar, { width: wide ? 80 : 20 }, { duration: 0.5, ease: "easeInOut" }));
    });
  }),

  // whileInView with viewport { once, amount: 0.5 }, inside a small scroll box; the box scrolls itself until you touch it
  "in-view": scene(560, 280, (s) => {
    const { gsap, motion } = s.libs;
    const scroller = el(s.page, { position: "absolute", inset: 0, overflowY: "auto", padding: "0 40px", boxSizing: "border-box" });
    el(scroller, { height: 300, display: "flex", alignItems: "center", justifyContent: "center", color: MUTED, fontFamily: MONO, fontSize: 13 }, "scroll down");
    [ORANGE, VIOLET, GREEN, AMBER].forEach((color) => {
      const section = el(scroller, { height: 140, marginBottom: 40, borderRadius: 14, background: "#17171d", borderLeft: `4px solid ${color}` });
      gsap.set(section, { opacity: 0, y: 40 });
      s.keep(
        motion.inView(
          section,
          () => {
            // no transition prop: y takes the move spring, opacity the default tween; returning nothing keeps it (once)
            s.play(motion.animate(section, { y: 0 }, MOVE_SPRING));
            s.play(motion.animate(section, { opacity: 1 }, PROP_TWEEN));
          },
          { root: scroller, amount: 0.5 },
        ),
      );
    });
    const auto = gsap.to(scroller, { scrollTop: () => scroller.scrollHeight - scroller.clientHeight, duration: 5, ease: "sine.inOut", delay: 0.6 });
    for (const type of ["wheel", "pointerdown", "touchstart"]) s.on(scroller, type, () => auto.kill());
  }),

  // drag="x" within ±100 px, elastic 0.2 past the bounds, scale 1.1 while dragged, momentum on let go
  drag: scene(560, 200, (s) => {
    const { gsap, motion, Draggable } = s.libs;
    el(s.page, { position: "absolute", left: 152, top: 99, width: 256, height: 2, background: LINE });
    label(s.page, "-100", { left: 136, top: 120 });
    label(s.page, "+100", { left: 392, top: 120 });
    label(s.page, "drag and fling", { left: 24, top: 20 });
    const knob = box(s.page, ORANGE, { position: "absolute", left: 252, top: 72, cursor: "grab", touchAction: "none" });
    const [d] = Draggable.create(knob, {
      type: "x",
      bounds: { minX: -100, maxX: 100 },
      edgeResistance: 1 - 0.2,
      inertia: true,
      onDragStart: () => s.play(motion.animate(knob, { scale: 1.1 }, SCALE_SPRING)),
      onRelease: () => s.play(motion.animate(knob, { scale: 1 }, SCALE_SPRING)),
    });
    s.keep(() => d.kill());
    // a nudge on start, so the bounds show without a pointer
    s.later(500, () => gsap.to(knob, { x: 80, duration: 0.5, ease: "power2.inOut", yoyo: true, repeat: 1, onUpdate: () => d.update() }));
  }),

  // layout: the width changes in layout at once, and the box is drawn from its old size with a spring (FLIP)
  layout: scene(560, 160, (s) => {
    const { motion } = s.libs;
    const panel = el(s.page, { position: "absolute", left: 130, top: 70, width: 100, height: 40, borderRadius: 8, background: VIOLET, transformOrigin: "0 50%" });
    panel.id = "panel";
    const state = label(s.page, "self.open = false", { left: 130, top: 36 });
    let open = false;
    s.every(1600, () => {
      const before = panel.getBoundingClientRect().width / scaleOf(panel, 560);
      open = !open;
      state.textContent = `self.open = ${open}`;
      const after = open ? 300 : 100;
      panel.style.width = `${after}px`;
      s.play(motion.animate(panel, { scaleX: [before / after, 1] }, { type: "spring", stiffness: 500, damping: 40 }));
    });
  }),

  // presence(self.open, ...): self.open flips on a timer; the panel animates in, and out before it is removed
  presence: scene(560, 200, (s) => {
    const { gsap } = s.libs;
    const timing = { duration: 0.25, ease: "power2.out" };
    const state = label(s.page, "", { left: 24, top: 20 });
    let panel: HTMLDivElement | undefined;
    s.every(1400, () => {
      if (panel) {
        const p = panel;
        panel = undefined;
        gsap.to(p, { opacity: 0, y: -12, ...timing, onComplete: () => p.remove() });
      } else {
        panel = el(s.page, { position: "absolute", left: 180, top: 70, width: 200, height: 70, borderRadius: 12, background: "#17171d", borderTop: `3px solid ${GREEN}` });
        gsap.fromTo(panel, { opacity: 0, y: 12 }, { opacity: 1, y: 0, ...timing });
      }
      state.textContent = `self.open = ${!!panel}`;
    });
  }),

  // x springs to 200 and back (x.animate in a click handler, on a timer here); the box follows `smooth`, a spring
  // after x, and fades with `opacity`, x mapped from [0, 200] to [1, 0]. The dot shows x itself.
  "motion-value": scene(560, 200, (s) => {
    const { motion } = s.libs;
    const x = motion.motionValue(0);
    const smooth = motion.motionValue(0);
    el(s.page, { position: "absolute", left: 160, top: 150, width: 256, height: 1, background: LINE });
    const dot = el(s.page, { position: "absolute", left: 182, top: 145, width: 10, height: 10, borderRadius: 5, background: MUTED });
    label(s.page, "x", { left: 140, top: 141 });
    const b = box(s.page, ORANGE, { position: "absolute", left: 160, top: 60 });
    label(s.page, "smooth, opacity", { left: 160, top: 30 });
    // use_spring(x, ...): a spring toward x every time x changes, keeping its velocity
    s.keep(x.on("change", (v: number) => s.play(motion.animate(smooth, v, { type: "spring", stiffness: 300, damping: 30 }))));
    s.keep(x.on("change", (v: number) => {
      dot.style.transform = `translateX(${v}px)`;
      b.style.opacity = String(Math.min(1, Math.max(0, 1 - v / 200)));
    }));
    s.keep(smooth.on("change", (v: number) => (b.style.transform = `translateX(${v}px)`)));
    s.keep(() => (x.destroy(), smooth.destroy()));
    let to = 0;
    s.every(2000, () => {
      to = to ? 0 : 200;
      s.play(motion.animate(x, to, { type: "spring", bounce: 0.3 }));
    });
  }),

  // use_scroll: the bar's scaleX is the scroll's y progress; the box scrolls itself until you touch it
  scroll: scene(560, 260, (s) => {
    const { gsap, motion } = s.libs;
    const body = el(s.page, { position: "absolute", inset: 0, overflowY: "auto" });
    el(body, { height: 2000, background: "repeating-linear-gradient(#0e0e12 0 60px, #14141a 60px 120px)" });
    const bar = el(s.page, { position: "absolute", top: 0, left: 0, height: 4, width: "100%", transformOrigin: "left", background: ORANGE, transform: "scaleX(0)" });
    s.keep(motion.scroll((p: number) => (bar.style.transform = `scaleX(${p})`), { container: body }));
    const auto = gsap.to(body, { scrollTop: () => body.scrollHeight - body.clientHeight, duration: 3, ease: "sine.inOut", yoyo: true, repeat: -1, repeatDelay: 0.5, delay: 0.5 });
    for (const type of ["wheel", "pointerdown", "touchstart"]) s.on(body, type, () => auto.kill());
  }),

  // the five calls as written, over again every few seconds
  "from-code": scene(640, 420, (s) => {
    const { gsap, motion } = s.libs;
    s.every(3600, () => {
      s.page.replaceChildren();
      label(s.page, "#box", { left: 24, top: 52 });
      const boxEl = box(s.page, ORANGE, { position: "absolute", left: 80, top: 34 });
      label(s.page, ".card", { left: 24, top: 152 });
      const cards = [0, 1, 2].map((i) => el(s.page, { position: "absolute", left: 80 + i * 110, top: 130, width: 96, height: 64, borderRadius: 10, background: "#17171d", borderTop: `3px solid ${[VIOLET, GREEN, AMBER][i]}` }));
      label(s.page, "#bar", { left: 24, top: 254 });
      const track = el(s.page, { position: "absolute", left: 80, top: 260, width: 320, height: 8, borderRadius: 4, background: LINE });
      const bar = el(track, { width: "0%", height: "100%", borderRadius: 4, background: BLUE });
      label(s.page, "#ball", { left: 470, top: 14 });
      const ball = el(s.page, { position: "absolute", left: 540, top: 20, width: 36, height: 36, borderRadius: 18, background: GREEN });
      gsap.to(boxEl, { x: 200, rotate: 360, duration: 1, ease: "power2.out" });
      gsap.from(cards, { y: 40, opacity: 0, stagger: 0.1 });
      gsap.fromTo(bar, { width: "0%" }, { width: "100%", duration: 2 });
      gsap.set(boxEl, { x: 0 });
      s.play(motion.animate(ball, { y: 300 }, { type: "spring", bounce: 0.4, visualDuration: 0.5 }));
    });
  }),

  // the timeline, played twice (repeat 1, yoyo), from the start again after a pause; "" is the end (no position)
  timeline: scene(560, 240, (s) => {
    const { gsap } = s.libs;
    const rows = [
      ["#a", ORANGE],
      ["#b", VIOLET],
    ].map(([name, color], i) => {
      label(s.page, name, { left: 40, top: 40 + i * 50 });
      return el(s.page, { position: "absolute", left: 90, top: 34 + i * 50, width: 20, height: 26, borderRadius: 6, background: color });
    });
    label(s.page, "#c", { left: 40, top: 140 });
    const c = box(s.page, GREEN, { position: "absolute", left: 90, top: 124, width: 40, height: 40 });
    const out = label(s.page, "", { left: 300, top: 140, color: GREEN });
    const tl = gsap.timeline({ repeat: 1, yoyo: true });
    tl.to(rows[0], { width: 100, duration: 0.5 })
      .to(rows[1], { width: 100, duration: 0.5 }, "<0.2")
      .addLabel("mid")
      .to(c, { opacity: 0.2 }, "mid+=0.25")
      .call(() => (out.textContent = "> at the end"), undefined, ">");
    s.every(4200, () => {
      out.textContent = "";
      tl.restart();
    });
  }),
};
