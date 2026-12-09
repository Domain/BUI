// Live previews for src/content/docs/javascript/animation.mdx, one per code block that animates something,
// used there as <AnimPreview demo="javascript/<name>">. Each runs the block's calls with the real GSAP / Motion.
import { el, type Demo } from "./dom";

type Style = Parameters<typeof el>[1];
const ORANGE = "#ff5a36";
const PURPLE = "#7c5cff";
const GREEN = "#2ad4a0";
const AMBER = "#ffb02e";
const BLUE = "#3aa0ff";
const MUTED = "#a9a69e";

/** The dark stage every preview draws on. */
const stage = (root: HTMLElement, width: number, height: number, style: Style = {}) =>
  el(root, { position: "relative", width, height, background: "#0e0e12", color: "#f4f1ea", overflow: "hidden", boxSizing: "border-box", ...style });

/** An element placed at (left, top) that the snippet names: "#id" sets its id, ".cls" its class. */
const named = (parent: HTMLElement, name: string, style: Style, text?: string) => {
  const d = el(parent, { position: "absolute", ...style }, text);
  if (name.startsWith("#")) d.id = name.slice(1);
  else if (name.startsWith(".")) d.className = name.slice(1);
  return d;
};

/** A small muted note, for what a name in the code stands for. */
const note = (parent: HTMLElement, left: number, top: number, text: string) =>
  el(parent, { position: "absolute", left, top, color: MUTED, fontSize: 13, fontFamily: "ui-monospace, monospace" }, text);

export const demos: Record<string, Demo> = {
  "gsap-intro": {
    width: 640,
    height: 330,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 640, 330);
        note(page, 24, 22, ".box");
        [0, 1, 2, 3].forEach((i) => named(page, ".box", { left: 24 + i * 52, top: 44, width: 40, height: 40, borderRadius: 8, background: ORANGE }));
        note(page, 24, 104, "#title");
        named(page, "#title", { left: 24, top: 122, fontSize: 30, fontWeight: 800 }, "Title");
        note(page, 300, 104, "el");
        const scaled = el(page, { position: "absolute", left: 300, top: 124, width: 44, height: 44, borderRadius: 22, background: PURPLE });
        ["#a", "#b", "#c"].forEach((id, i) => {
          note(page, 24, 192 + i * 26, id);
          named(page, id, { left: 60, top: 196 + i * 26, width: 20, height: 12, borderRadius: 6, background: [GREEN, AMBER, BLUE][i] });
        });
        note(page, 300, 192, "t");
        const tEl = el(page, { position: "absolute", left: 330, top: 190, width: 24, height: 24, borderRadius: 6, background: GREEN });
        const done = note(page, 300, 230, "");

        gsap.to(".box", { x: 200, duration: 1, ease: "elastic.out(1, 0.3)", stagger: 0.1 });
        gsap.from("#title", { opacity: 0, y: 20 });
        gsap.fromTo(scaled, { scale: 0.8 }, { scale: 1, ease: "back.out(2)" });

        const tl = gsap.timeline({ repeat: 1, yoyo: true, defaults: { duration: 0.5 } });
        tl.to("#a", { width: 100 })
          .to("#b", { width: 100 }, "<0.2")
          .addLabel("mid")
          .to("#c", { opacity: 0.2 }, "mid+=0.25");

        const t = gsap.to(tEl, { x: 100, onComplete() { done.textContent = "done"; } });
        t.pause(); t.seek(0.5); t.reverse(); t.progress(0.25);
      }, root);
      return () => ctx.revert();
    },
  },

  counter: {
    width: 560,
    height: 220,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 560, 220, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" });
        el(page, { color: MUTED, fontSize: 14 }, "label");
        const label = el(page, { fontSize: 72, fontWeight: 800, fontVariantNumeric: "tabular-nums" }, "0");
        const state = { score: 0 };
        gsap.to(state, { score: 100, duration: 2, onUpdate() { label.textContent = String(Math.round(state.score)); } });
      }, root);
      return () => ctx.revert();
    },
  },

  callbacks: {
    width: 560,
    height: 200,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 560, 200);
        note(page, 40, 50, "#bar");
        named(page, "#bar", { left: 40, top: 76, width: 20, height: 18, borderRadius: 9, background: ORANGE });
        note(page, 40, 130, "console:");
        const out = el(page, { position: "absolute", left: 120, top: 128, fontSize: 15, fontFamily: "ui-monospace, monospace" });
        function log(this: any, name: string, what: string) { out.textContent = `${name} ${what} ${this.progress()}`; }
        gsap.to("#bar", { width: 300, onComplete: log, onCompleteParams: ["bar", "done"] });
      }, root);
      return () => ctx.revert();
    },
  },

  timeline: {
    width: 640,
    height: 300,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 640, 300);
        named(page, ".title", { left: 48, top: 48, fontSize: 44, fontWeight: 800 }, "Make it move");
        named(page, ".subtitle", { left: 48, top: 112, fontSize: 18, color: MUTED }, "One timeline, three steps, one label.");
        ["Start", "Docs", "GitHub"].forEach((text, i) =>
          named(page, ".cta", { left: 48 + i * 130, top: 170, padding: "10px 22px", borderRadius: 24, background: [ORANGE, PURPLE, GREEN][i], color: "#0e0e12", fontWeight: 700 }, text),
        );
        note(page, 48, 250, "console:");
        const out = note(page, 128, 250, "");
        let shown = 0;
        const tl = gsap.timeline({ defaults: { duration: 0.6, ease: "power2.out" }, repeat: -1, repeatDelay: 1 });
        tl.from(".title", { y: 40, opacity: 0 })
          .from(".subtitle", { y: 20, opacity: 0 }, "-=0.3")
          .addLabel("buttons")
          .from(".cta", { scale: 0.8, opacity: 0, stagger: 0.1 }, "buttons")
          .call(() => { out.textContent = `shown${++shown > 1 ? ` (x${shown})` : ""}`; }, null, ">");
      }, root);
      return () => ctx.revert();
    },
  },

  "custom-ease": {
    width: 560,
    height: 240,
    run(root, { gsap, motion }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 560, 240);
        el(page, { position: "absolute", left: 60, right: 60, top: 190, height: 2, background: "#26262e" });
        note(page, 60, 24, "#ball, ease: 'hop'");
        named(page, "#ball", { left: 260, top: 150, width: 40, height: 40, borderRadius: 20, background: ORANGE });
        // CustomEase.create('hop', 'M0,0 C0.2,0.8 0.4,1 1,1'): that path is one cubic Bezier, Motion's cubicBezier here
        const hop = motion.cubicBezier(0.2, 0.8, 0.4, 1);
        gsap.to("#ball", { y: -80, ease: hop });
      }, root);
      return () => ctx.revert();
    },
  },

  "motion-intro": {
    width: 640,
    height: 300,
    run(root, { motion }) {
      const page = stage(root, 640, 300);
      note(page, 24, 20, ".card");
      const cards = [0, 1, 2, 3].map((i) =>
        named(page, ".card", { left: 24 + i * 150, top: 42, width: 136, height: 70, borderRadius: 12, background: "#17171d", borderTop: `3px solid ${[ORANGE, PURPLE, GREEN, AMBER][i]}`, opacity: 0 }),
      );
      note(page, 24, 136, "el");
      const box = el(page, { position: "absolute", left: 60, top: 132, width: 28, height: 28, borderRadius: 6, background: BLUE });
      note(page, 24, 186, "x");
      el(page, { position: "absolute", left: 60, top: 196, width: 300, height: 4, background: "#26262e" });
      const xDot = el(page, { position: "absolute", left: 54, top: 192, width: 12, height: 12, borderRadius: 6, background: ORANGE });
      note(page, 24, 236, "console:");
      const out = el(page, { position: "absolute", left: 104, top: 234, fontSize: 15, fontFamily: "ui-monospace, monospace", fontVariantNumeric: "tabular-nums" });

      const x = motion.motionValue(0);
      const off = x.on("change", (v: number) => { xDot.style.transform = `translateX(${v * 3}px)`; });
      const controls = [
        motion.animate(cards, { y: 20 }, { duration: 0 }),
        motion.animate(cards, { opacity: 1, y: 0 }, { duration: 0.4, delay: motion.stagger(0.05) }),
        motion.animate(box, { x: 100 }, { type: "spring", stiffness: 300, damping: 20 }),
        motion.animate(x, 100, { type: "spring", bounce: 0.25, duration: 0.5 }),
        motion.animate(0, 100, { onUpdate: (v: number) => { out.textContent = String(v); } }),
      ];
      return () => {
        controls.forEach((c) => c.stop());
        off();
        x.destroy();
      };
    },
  },

  count: {
    width: 560,
    height: 220,
    run(root, { motion }) {
      const page = stage(root, 560, 220, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" });
      el(page, { color: MUTED, fontSize: 14 }, "label");
      const label = el(page, { fontSize: 72, fontWeight: 800, fontVariantNumeric: "tabular-nums" }, "0");
      const c = motion.animate(0, 1250, { duration: 1.5, ease: "easeOut", onUpdate: (v: number) => { label.textContent = String(Math.round(v)); } });
      return () => c.stop();
    },
  },

  "per-property": {
    width: 560,
    height: 220,
    run(root, { motion }) {
      const page = stage(root, 560, 220);
      note(page, 60, 50, "#card: x springs, opacity is 0.2 s linear");
      const card = named(page, "#card", { left: 60, top: 84, width: 160, height: 90, borderRadius: 14, background: "#17171d", borderTop: `3px solid ${PURPLE}`, opacity: 0 });
      const c = motion.animate(card, { x: 200, opacity: 1 }, {
        x: { type: "spring", stiffness: 300 },
        default: { duration: 0.2, ease: "linear" },
      });
      return () => c.stop();
    },
  },

  follow: {
    width: 560,
    height: 220,
    run(root, { motion }) {
      const page = stage(root, 560, 220);
      note(page, 40, 50, "box");
      const box = el(page, { position: "absolute", left: 40, top: 80, width: 40, height: 40, borderRadius: 8, background: ORANGE });
      note(page, 40, 150, "readout:");
      const readout = el(page, { position: "absolute", left: 116, top: 146, fontSize: 18, fontWeight: 700, fontVariantNumeric: "tabular-nums" }, "0");

      const x = motion.motionValue(0);
      // box.style = { x }: the box follows x
      const bind = x.on("change", (v: number) => { box.style.transform = `translateX(${v}px)`; });
      const off = x.on("change", (v: number) => { readout.textContent = v.toFixed(0); });
      const c = motion.animate(x, 300, { type: "spring", bounce: 0.4 });
      return () => {
        c.stop();
        bind();
        off();
        x.destroy();
      };
    },
  },

  "set-motion": {
    width: 560,
    height: 260,
    run(root, { motion, Draggable }) {
      const page = stage(root, 560, 260);
      note(page, 40, 30, "hover it, drag it along x");
      el(page, { position: "absolute", left: 40, right: 40, top: 160, height: 2, background: "#26262e" });
      // drag: 'x' on an outer box (Draggable), the motion props on the element inside it
      const holder = el(page, { position: "absolute", left: 200, top: 100, cursor: "grab", touchAction: "none" });
      const card = el(holder, { width: 160, height: 120, borderRadius: 16, background: ORANGE, color: "#0e0e12", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0 }, "el");
      const transition = { type: "spring", stiffness: 400, damping: 30 };
      const controls = [
        motion.animate(card, { opacity: 0, y: 20 }, { duration: 0 }),
        motion.animate(card, { opacity: 1, y: 0 }, transition),
      ];
      const offHover = motion.hover(card, () => {
        motion.animate(card, { scale: 1.05 }, transition);
        return () => motion.animate(card, { scale: 1 }, transition);
      });
      const [drag] = Draggable.create(holder, { type: "x", bounds: page });
      return () => {
        controls.forEach((c) => c.stop());
        offHover();
        drag.kill();
      };
    },
  },

  variants: {
    width: 560,
    height: 220,
    run(root, { motion }) {
      const page = stage(root, 560, 220, { display: "flex", alignItems: "center", justifyContent: "center" });
      const card = el(page, { width: 220, height: 110, borderRadius: 16, background: "#17171d", borderTop: `3px solid ${GREEN}`, padding: 18, boxSizing: "border-box", opacity: 0 }, "card");
      const variants = { hidden: { opacity: 0, y: 20 }, shown: { opacity: 1, y: 0 } };
      const controls = [motion.animate(card, variants.hidden, { duration: 0 }), motion.animate(card, variants.shown)];
      return () => controls.forEach((c) => c.stop());
    },
  },

  exit: {
    width: 560,
    height: 260,
    run(root, { motion }) {
      const page = stage(root, 560, 260, { padding: "28px 120px" });
      note(page, 120, 6, "list");
      const list = el(page, { display: "flex", flexDirection: "column" });
      const running = new Set<any>();
      const play = (c: any) => {
        running.add(c);
        c.finished.then(() => running.delete(c), () => {});
        return c;
      };
      let n = 0;
      const add = (enter: boolean) => {
        const toast = el(list, { height: 44, overflow: "hidden", flexShrink: 0 });
        el(toast, { height: 36, lineHeight: "36px", borderRadius: 10, background: "#17171d", borderLeft: `3px solid ${[ORANGE, PURPLE, GREEN, AMBER, BLUE][n % 5]}`, paddingLeft: 14 }, `toast ${++n}`);
        if (enter) play(motion.animate(toast, { opacity: [0, 1], height: [0, 44] }, { duration: 0.25 }));
      };
      [0, 1, 2, 3].forEach(() => add(false));
      // every 1.4 s the top toast leaves with its exit, and a new one comes in at the bottom
      const timer = setInterval(() => {
        const toast = list.firstElementChild as HTMLElement | null;
        if (toast) play(motion.animate(toast, { opacity: 0, height: 0 }, { duration: 0.25 })).finished.then(() => toast.remove(), () => {});
        add(true);
      }, 1400);
      return () => {
        clearInterval(timer);
        running.forEach((c) => c.stop());
      };
    },
  },

  "react-card": {
    width: 560,
    height: 240,
    run(root, { motion }) {
      const page = stage(root, 560, 240, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 });
      const div = el(page, { width: 220, height: 120, borderRadius: 16, background: PURPLE, color: "#0e0e12", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0, cursor: "pointer" }, "motion.div");
      el(page, { color: MUTED, fontSize: 13 }, "hover it");
      const transition = { type: "spring", stiffness: 400 };
      const controls = [motion.animate(div, { opacity: 0, y: 20 }, { duration: 0 }), motion.animate(div, { opacity: 1, y: 0 }, transition)];
      const offHover = motion.hover(div, () => {
        motion.animate(div, { scale: 1.05 }, transition);
        return () => motion.animate(div, { scale: 1 }, transition);
      });
      return () => {
        controls.forEach((c) => c.stop());
        offHover();
      };
    },
  },

  "react-progress": {
    width: 560,
    height: 200,
    run(root, { motion }) {
      const page = stage(root, 560, 200, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 });
      const track = el(page, { width: 300, height: 6, borderRadius: 3, background: "#26262e", cursor: "pointer" });
      const bar = el(track, { height: 6, width: 0, borderRadius: 3, background: ORANGE });
      el(page, { color: MUTED, fontSize: 13 }, "click it (it also clicks itself)");

      // useMotionValue, useSpring(progress, { stiffness: 200, damping: 30 }), useTransform(smooth, [0, 1], [0, 300])
      const progress = motion.motionValue(0);
      const smooth = motion.motionValue(0);
      const toWidth = motion.transform([0, 1], [0, 300]);
      let spring: any;
      const offs = [
        progress.on("change", (v: number) => { spring?.stop(); spring = motion.animate(smooth, v, { type: "spring", stiffness: 200, damping: 30 }); }),
        smooth.on("change", (v: number) => { bar.style.width = `${toWidth(v)}px`; }),
      ];
      const click = () => progress.set(Math.random());
      track.addEventListener("click", click);
      click();
      const timer = setInterval(click, 1600);
      return () => {
        clearInterval(timer);
        track.removeEventListener("click", click);
        spring?.stop();
        offs.forEach((o) => o());
        progress.destroy();
        smooth.destroy();
      };
    },
  },

  waapi: {
    width: 560,
    height: 200,
    run(root) {
      const page = stage(root, 560, 200, { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 });
      const box = el(page, { width: 120, height: 70, borderRadius: 12, background: BLUE, opacity: 0 });
      const state = note(page, 0, 0, "a.playState: running");
      state.style.position = "static";
      const a = box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: "ease-out", fill: "forwards" });
      a.finished.then(() => { state.textContent = "await a.finished: resolved"; }, () => {});
      return () => a.cancel();
    },
  },

  "svelte-fly": {
    width: 560,
    height: 220,
    run(root) {
      const page = stage(root, 560, 220, { display: "flex", alignItems: "center", justifyContent: "center" });
      const state = note(page, 24, 20, "open = false");
      // fly={{ y: 20, duration: 300 }}: Svelte's fly goes from y + 20 and opacity 0, with its default cubicOut
      const fly = [{ opacity: 0, transform: "translateY(20px)" }, { opacity: 1, transform: "none" }];
      const options = { duration: 300, easing: "cubic-bezier(0.33, 1, 0.68, 1)" };
      let div: HTMLDivElement | undefined;
      let anim: Animation | undefined;
      let open = false;
      const toggle = () => {
        open = !open;
        state.textContent = `open = ${open}`;
        anim?.cancel();
        if (open) {
          div ??= el(page, { padding: "16px 30px", borderRadius: 12, background: GREEN, color: "#0e0e12", fontSize: 22, fontWeight: 800 }, "hello");
          anim = div.animate(fly, options);
        } else if (div) {
          const leaving = div;
          anim = leaving.animate(fly, { ...options, direction: "reverse", fill: "forwards" });
          anim.finished.then(() => { leaving.remove(); if (div === leaving) div = undefined; }, () => {});
        }
      };
      toggle();
      const timer = setInterval(toggle, 1300);
      return () => {
        clearInterval(timer);
        anim?.cancel();
      };
    },
  },

  "slide-test": {
    width: 640,
    height: 220,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = stage(root, 640, 220);
        const left = 60;
        const SCALE = 4; // the box is 10 px tall; drawn 4x so it shows
        [10, 60, 110].forEach((w) => {
          el(page, { position: "absolute", left: left + w * SCALE, top: 70, width: 1, height: 70, background: "#26262e" });
          note(page, left + w * SCALE - 10, 148, String(w));
        });
        const box = el(page, { position: "absolute", left, top: 90, width: 10 * SCALE, height: 10 * SCALE, background: ORANGE, borderRadius: 4 });
        const step = note(page, left, 30, "");
        const result = note(page, left, 180, "");
        // the box's own width is animated, drawn SCALE times wider; seek() runs no callbacks, so it is drawn after each step
        const size = { width: 10 };
        const tween = gsap.to(size, { width: 110, duration: 1, ease: "none", paused: true });
        const draw = () => { box.style.width = `${size.width * SCALE}px`; };
        const tl = gsap.timeline({ repeat: -1 });
        tl.call(() => { tween.seek(0); draw(); step.textContent = "gsap.to(box, { width: 110, duration: 1, ease: 'none' })"; result.textContent = ""; }, null, 0)
          .call(() => { tween.seek(0.5); draw(); step.textContent = "await app.advanceClock(500)"; }, null, 1)
          .call(() => { result.textContent = `width ${Math.round(size.width)}: assert.ok(Math.abs(width - 60) < 1) passes`; }, null, 1.6)
          .call(() => {}, null, 3.4);
      }, root);
      return () => ctx.revert();
    },
  },
};
