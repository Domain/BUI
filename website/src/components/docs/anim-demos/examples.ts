// Browser versions of examples/animation/*.js: the same elements, styles and gsap / motion calls, run by
// the real GSAP and Motion libraries on browser DOM (BUI runs the same calls natively).
import { el, scaleOf, type Demo } from "./dom";

export const demos: Record<string, Demo> = {
  hero: {
    width: 760,
    height: 420,
    run(root, { gsap }) {
      const ctx = gsap.context(() => {
        const page = el(root, { position: "relative", width: 760, height: 420, background: "#0e0e12", color: "#f4f1ea", display: "flex", flexDirection: "column", justifyContent: "center", paddingLeft: 64, boxSizing: "border-box" });
        const row = el(page, { display: "flex", paddingBottom: 6 });
        const letters = [..."MAKE IT MOVE."].map((ch) => el(row, { fontSize: 76, fontWeight: 800, letterSpacing: -2, whiteSpace: "pre", lineHeight: 1.1 }, ch));
        const rule = el(page, { width: 220, height: 4, background: "#ff5a36", marginTop: 10, marginBottom: 18 });
        const sub = el(page, { fontSize: 18, color: "#a9a69e", opacity: 0 }, "Springs, timelines and staggers, on one native engine.");
        const button = el(page, { marginTop: 28, padding: "12px 26px", borderRadius: 30, background: "#f4f1ea", color: "#0e0e12", fontWeight: 700, width: "fit-content", opacity: 0 }, "Get started");
        const dots = [0, 1, 2].map((i) => el(page, { position: "absolute", right: 60 + i * 46, top: 40 + (i % 2) * 36, width: 22, height: 22, borderRadius: 11, background: ["#ff5a36", "#7c5cff", "#2ad4a0"][i] }));

        gsap.set(rule, { scaleX: 0 });
        const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
        tl.from(letters, { y: 90, rotate: 10, opacity: 0, duration: 0.9, stagger: 0.04 })
          .fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: "expo.inOut" }, "-=0.4")
          .to(sub, { opacity: 1, y: 0, duration: 0.7 }, "-=0.5")
          .fromTo(button, { y: 30, scale: 0.8 }, { y: 0, scale: 1, opacity: 1, duration: 0.8, ease: "back.out(2)" }, "-=0.4");
        gsap.from(dots, { scale: 0, duration: 0.8, ease: "elastic.out(1, 0.4)", stagger: 0.12, delay: 0.6 });
        gsap.to(dots, { y: -16, duration: 1.4, ease: "sine.inOut", repeat: -1, yoyo: true, stagger: { each: 0.25 }, delay: 1.2 });
      }, root);
      return () => ctx.revert();
    },
  },

  cards: {
    width: 760,
    height: 460,
    run(root, { gsap, motion }) {
      const CARDS = [
        { title: "Springs", stat: 120, unit: "fps feel", color: "#ff5a36" },
        { title: "Timelines", stat: 48, unit: "tweens, one clock", color: "#7c5cff" },
        { title: "Staggers", stat: 96, unit: "items per call", color: "#2ad4a0" },
        { title: "Eases", stat: 41, unit: "named curves", color: "#ffb02e" },
        { title: "Drag", stat: 100, unit: "% inertia", color: "#3aa0ff" },
        { title: "Layout", stat: 0, unit: "jank", color: "#ff4fa3" },
      ];
      const stops: (() => void)[] = [];
      const spring = { type: "spring", stiffness: 380, damping: 22 } as const;
      const ctx = gsap.context(() => {
        const page = el(root, { width: 760, height: 460, background: "#0e0e12", boxSizing: "border-box", padding: 36 });
        const head = el(page, { color: "#f4f1ea", fontSize: 30, fontWeight: 800, marginBottom: 22 }, "What you get");
        const grid = el(page, { display: "flex", flexWrap: "wrap", gap: 16 });
        // gsap moves the slot in; Motion springs the card inside it on hover and press (BUI's whileHover / whileTap)
        const slots = CARDS.map((c, i) => {
          const slot = el(grid, { opacity: 0 });
          const card = el(slot, { width: 216, height: 150, borderRadius: 16, background: "#17171d", padding: 18, boxSizing: "border-box", borderTop: `3px solid ${c.color}`, cursor: "pointer" });
          el(card, { color: "#a9a69e", fontSize: 14 }, c.title);
          const number = el(card, { color: "#f4f1ea", fontSize: 48, fontWeight: 800, marginTop: 10, lineHeight: 1.1 }, "0");
          el(card, { color: c.color, fontSize: 13 }, c.unit);
          stops.push(
            motion.hover(card, () => {
              motion.animate(card, { y: -8, scale: 1.04, rotate: -1.5 }, spring);
              return () => motion.animate(card, { y: 0, scale: 1, rotate: 0 }, spring);
            }),
            motion.press(card, () => {
              motion.animate(card, { scale: 0.97 }, spring);
              return () => motion.animate(card, { scale: 1.04 }, spring);
            }),
          );
          const count = motion.animate(0, c.stat, { duration: 1.2, delay: 0.25 + i * 0.09, ease: "easeOut", onUpdate: (v: number) => { number.textContent = String(Math.round(v)); } });
          stops.push(() => count.stop());
          return slot;
        });
        gsap.fromTo(slots, { y: 70, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.09 });
        gsap.from(head, { x: -30, opacity: 0, duration: 0.8, ease: "expo.out" });
      }, root);
      return () => {
        stops.forEach((s) => s());
        ctx.revert();
      };
    },
  },

  magnetic: {
    width: 640,
    height: 300,
    run(root, { gsap, motion }) {
      const PILLS = [["Work", "#ff5a36"], ["About", "#7c5cff"], ["Contact", "#2ad4a0"]];
      const offs: (() => void)[] = [];
      const ctx = gsap.context(() => {
        const page = el(root, { width: 640, height: 300, background: "#0e0e12", display: "flex", alignItems: "center", justifyContent: "center", gap: 40 });
        const pills = PILLS.map(([text, color]) => {
          const zone = el(page, { padding: 36 });
          const pill = el(zone, { padding: "16px 34px", borderRadius: 40, background: color, color: "#0e0e12", fontWeight: 800, fontSize: 18 });
          const label = el(pill, {}, text);
          const move = (e: PointerEvent) => {
            const box = pill.getBoundingClientRect();
            const s = scaleOf(root, 640);
            // how far the pointer is from the pill's center, in the example's pixels
            const dx = (e.clientX - (box.x + box.width / 2)) / s;
            const dy = (e.clientY - (box.y + box.height / 2)) / s;
            motion.animate(pill, { x: dx * 0.4, y: dy * 0.4 }, { type: "spring", stiffness: 220, damping: 14 });
            motion.animate(label, { x: dx * 0.15, y: dy * 0.15 }, { type: "spring", stiffness: 220, damping: 14 });
          };
          const leave = () => {
            motion.animate(pill, { x: 0, y: 0 }, { type: "spring", stiffness: 300, damping: 8 });
            motion.animate(label, { x: 0, y: 0 }, { type: "spring", stiffness: 300, damping: 8 });
          };
          zone.addEventListener("pointermove", move);
          zone.addEventListener("pointerleave", leave);
          offs.push(() => {
            zone.removeEventListener("pointermove", move);
            zone.removeEventListener("pointerleave", leave);
          });
          return pill;
        });
        gsap.from(pills, { scale: 0.4, opacity: 0, duration: 0.8, ease: "back.out(2.2)", stagger: 0.12 });
      }, root);
      return () => {
        offs.forEach((o) => o());
        ctx.revert();
      };
    },
  },

  playground: {
    width: 760,
    height: 460,
    run(root, { gsap, Draggable }) {
      let drag: any;
      const ctx = gsap.context(() => {
        const page = el(root, { position: "relative", width: 760, height: 460, background: "#0e0e12", color: "#f4f1ea", overflow: "hidden" });
        const lane = el(page, { height: 70, overflow: "hidden", borderBottom: "1px solid #26262e" });
        const track = el(lane, { display: "flex", width: "max-content", paddingTop: 12 });
        const words = ["SPRINGS", "TIMELINES", "STAGGERS", "EASES", "DRAG", "LAYOUT"];
        for (let copy = 0; copy < 2; copy++) for (const w of words) el(track, { fontSize: 34, fontWeight: 800, marginRight: 36, whiteSpace: "pre", color: "#f4f1ea" }, `${w}  /`);
        gsap.to(track, { x: -track.offsetWidth / 2, duration: 14, ease: "none", repeat: -1 });

        // BUI's drag props (drag, dragConstraints, dragElastic, whileDrag): GSAP's Draggable with inertia here
        const arena = el(page, { position: "absolute", left: 40, top: 110, width: 400, height: 300, borderRadius: 18, background: "#14141a", border: "1px solid #26262e" });
        el(arena, { position: "absolute", left: 16, top: 12, color: "#6e6c66", fontSize: 13 }, "drag and fling");
        const puck = el(arena, { position: "absolute", left: 170, top: 120, width: 60, height: 60, borderRadius: 30, background: "#ff5a36", cursor: "grab", touchAction: "none" });
        [drag] = Draggable.create(puck, {
          bounds: arena,
          inertia: true,
          edgeResistance: 0.8,
          onPress: () => gsap.to(puck, { scale: 1.15, duration: 0.2 }),
          onRelease: () => gsap.to(puck, { scale: 1, duration: 0.3, ease: "back.out(3)" }),
        });

        const eq = el(page, { position: "absolute", left: 480, top: 110, width: 240, height: 300, display: "flex", alignItems: "flex-end", gap: 8 });
        const bars = Array.from({ length: 9 }, (_, i) => el(eq, { flex: 1, height: 240, borderRadius: 6, background: ["#ff5a36", "#7c5cff", "#2ad4a0"][i % 3], transformOrigin: "50% 100%" }));
        bars.forEach((bar, i) => {
          gsap.fromTo(bar, { scaleY: 0.15 }, { scaleY: 1, duration: 0.7, ease: "sine.inOut", repeat: -1, yoyo: true, delay: Math.abs(i - 4) * 0.09 });
        });
      }, root);
      return () => {
        drag?.kill();
        ctx.revert();
      };
    },
  },
};
