"use client";

/*
 * Dish Orbit Carousel: a kitchen-display style menu. The plated dish sits on the left;
 * changing dish swings it out over the top on a wide orbit while the next plate swings
 * in from the other side. The two-weight title wipes out and back in, the detail card
 * cross-fades, and a band behind the scene turns and takes the dish's colour. The page
 * scroll drives it: the section pins and each stretch of scroll brings the next dish.
 * Arrows, thumbnails, the side pager, arrow keys and swipes jump too.
 *
 * Adapted for Eat Easy (animated with Motion instead of GSAP): plates are photos cut to a circle with a plate rim, the actions
 * are links into the restaurant, and colours come from the brand palette.
 */

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, stagger, useMotionValueEvent, useScroll, type AnimationPlaybackControls } from "motion/react";

export type Dish = {
  /** Thin first title line. */
  title: string;
  /** Heavy second title line. */
  subtitle: string;
  image: string;
  alt: string;
  eyebrow?: string;
  label: string;
  rating: number;
  reviews: number;
  restaurant: string;
  price: string;
  description: string;
  ingredients: string[];
  accent: string;
  href: string;
};

const wrapIndex = (i: number, n: number) => (n <= 0 ? 0 : ((Math.round(i) % n) + n) % n);
const stepDirection = (from: number, to: number, n: number): 1 | -1 => {
  const fwd = (((to - from) % n) + n) % n;
  return fwd <= n - fwd ? 1 : -1;
};
const stripStart = (index: number, n: number, visible: number) =>
  n <= visible ? 0 : Math.max(0, Math.min(index - 1, n - visible));
const fitSize = (chars: number, max: number, width: number, em: number) => Math.min(max, width / (Math.max(1, chars) * em));

function arcPath(a0: number, a1: number, cx: number, cy: number, r: number, w: number, steps = 48) {
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = ((a0 + (a1 - a0) * t) * Math.PI) / 180;
    const h = (w / 2) * Math.pow(Math.sin(Math.PI * t), 0.45);
    const c = Math.cos(a);
    const s = Math.sin(a);
    outer.push((cx + c * (r + h)).toFixed(1) + " " + (cy + s * (r + h)).toFixed(1));
    inner.push((cx + c * (r - h)).toFixed(1) + " " + (cy + s * (r - h)).toFixed(1));
  }
  return "M" + outer.join("L") + "L" + inner.reverse().join("L") + "Z";
}

const ARC_REST = [[50, 98], [46, 124], [60, 126], [40, 100]];
const arcRest = (i: number) => ARC_REST[((i % ARC_REST.length) + ARC_REST.length) % ARC_REST.length];
const ARC_SWEEP = [38, 146];

const ORBIT_X = 241;
const ORBIT_Y = -448;
const ORBIT_R = 650;
const SCROLL_PER_DISH = 0.7;
const SWING = 50;
const ITEM = 118;
const VISIBLE = 4;

const CSS =
  ".dsh-trk{position:relative;width:100%}" +
  ".dsh-root{--bg:transparent;--fg:#fff;--muted:#a5a5ba;--primary:#ffb01d;--dsh-ts:1;position:sticky;top:0;overflow:hidden;width:100%;background:var(--bg);color:var(--fg);" +
  "font-family:var(--font-display),ui-sans-serif,system-ui,sans-serif;container-type:inline-size;-webkit-tap-highlight-color:transparent}" +
  ".dsh-root *{box-sizing:border-box}" +
  ".dsh-root:focus-visible{outline:2px solid var(--primary);outline-offset:-4px}" +
  ".dsh-canvas{position:absolute;left:50%;top:calc(50% + 32px);width:960px;height:540px;transform:translate(-50%,-50%) scale(var(--dsh-s,1));transform-origin:50% 50%}" +
  ".dsh-arc{position:absolute;left:0;top:0;width:960px;height:540px;overflow:visible;pointer-events:none}" +
  ".dsh-btn{appearance:none;border:0;background:none;color:inherit;font:inherit;padding:0;margin:0;cursor:pointer}" +
  ".dsh-btn:focus-visible{outline:2px solid var(--primary);outline-offset:3px;border-radius:10px}" +
  ".dsh-kicker{position:absolute;left:72px;top:32px;font-size:12px;font-weight:700;letter-spacing:.28em;text-transform:uppercase;color:#f0661a}" +
  ".dsh-pager{position:absolute;left:32px;top:184px;display:flex;flex-direction:column;align-items:center;gap:7px}" +
  ".dsh-dot{width:14px;height:10px;display:grid;place-items:center;transition:height .45s cubic-bezier(.3,.7,.2,1)}" +
  ".dsh-dot i{display:block;width:3px;height:3px;border-radius:3px;background:#ffb01d;opacity:.45;transition:height .45s cubic-bezier(.3,.7,.2,1),opacity .3s}" +
  ".dsh-dot[aria-current] i{height:22px;opacity:.9}" +
  ".dsh-dot[aria-current]{height:26px}" +
  ".dsh-plates{position:absolute;left:72px;top:84px;width:245px;height:245px;touch-action:pan-y}" +
  ".dsh-orbit{position:absolute;inset:0;transform-origin:69% -217%;visibility:hidden;will-change:transform}" +
  ".dsh-plate{width:100%;height:100%;border-radius:50%;padding:11px;background:radial-gradient(circle at 35% 30%,#4a4a6a,#32324d 70%,#2c2c45);" +
  "box-shadow:0 30px 60px -12px rgba(0,0,0,.6),0 0 0 1px rgba(255,255,255,.08),0 0 80px -10px rgba(255,123,44,.25)}" +
  ".dsh-plate img{display:block;width:100%;height:100%;max-width:none;border-radius:50%;object-fit:cover;user-select:none;-webkit-user-drag:none}" +
  ".dsh-head{position:absolute;left:350px;top:68px;width:324px;height:186px}" +
  ".dsh-hd{position:absolute;inset:0;visibility:hidden}" +
  ".dsh-eye{font-size:12.5px;font-weight:600;letter-spacing:.01em;margin:0 0 8px 2px;color:#c4c0d7}" +
  ".dsh-t1,.dsh-t2{display:block;white-space:nowrap;line-height:1.04;text-transform:uppercase;margin:0}" +
  ".dsh-t1{font-weight:300;letter-spacing:-.015em;margin-top:2px}" +
  ".dsh-t2{font-weight:800;letter-spacing:-.025em;margin-top:6px;background:linear-gradient(90deg,#ffb01d,#ff7b2c);-webkit-background-clip:text;background-clip:text;color:transparent}" +
  ".dsh-acts{position:absolute;left:350px;top:278px;max-width:334px;display:flex;flex-wrap:nowrap;gap:12px;font-size:13px;font-weight:700}" +
  ".dsh-acts a{display:flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:12px;text-decoration:none;color:inherit;white-space:nowrap;flex-shrink:0}" +
  ".dsh-acts a:focus-visible{outline:2px solid var(--primary);outline-offset:3px}" +
  ".dsh-order{background:linear-gradient(90deg,#ffb01d,#ff7b2c);color:#fff!important;box-shadow:0 10px 24px -12px rgba(255,123,44,.8)}" +
  ".dsh-menu{background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.15);max-width:210px;overflow:hidden}" +
  ".dsh-card{position:absolute;left:700px;top:108px;width:228px;padding:18px 20px 20px;border-radius:20px;" +
  "background:rgba(50,50,77,.6);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);" +
  "box-shadow:0 0 0 1px rgba(255,255,255,.1) inset,0 30px 60px -24px rgba(0,0,0,.6)}" +
  ".dsh-tabs{display:flex;justify-content:space-between;padding:0 6px 0 20px;font-size:12px;margin-bottom:18px}" +
  ".dsh-tab{color:var(--muted);font-weight:500;padding:3px 0}" +
  ".dsh-tab[aria-selected=true]{color:var(--fg);font-weight:700}" +
  ".dsh-bodies{display:grid}" +
  ".dsh-body{grid-area:1/1;visibility:hidden}" +
  ".dsh-rate{position:relative;height:62px;margin:0 0 14px 6px}" +
  ".dsh-badge{position:absolute;left:0;top:0;width:46px;height:62px;border-radius:10px}" +
  ".dsh-badge svg{position:absolute;left:17px;bottom:9px;width:12px;height:12px;fill:#212134;opacity:.8}" +
  ".dsh-num{position:absolute;left:10px;top:4px;font-size:36px;font-weight:700;letter-spacing:-.04em;line-height:1}" +
  ".dsh-chef{font-size:18px;font-weight:700;letter-spacing:-.01em;margin:0}" +
  ".dsh-kit{font-size:11px;color:var(--muted);margin:3px 0 12px}" +
  ".dsh-desc{font-size:12.5px;line-height:1.4;margin:0;min-height:52px;color:#c0c0cf}" +
  ".dsh-ing{display:flex;flex-wrap:wrap;gap:5px;margin:0;padding:0;list-style:none;min-height:52px}" +
  ".dsh-ing li{font-size:11px;padding:4px 9px;border-radius:99px;background:rgba(255,255,255,.08);color:#dcdce4}" +
  ".dsh-foot{display:flex;align-items:center;justify-content:space-between;margin-top:18px;font-size:11px;color:var(--muted)}" +
  ".dsh-price{font-size:15px;font-weight:800;color:var(--fg)}" +
  ".dsh-strip{position:absolute;left:72px;top:388px;width:550px;height:122px;display:flex;align-items:center}" +
  ".dsh-arrow{width:36px;height:36px;display:grid;place-items:center;flex:none}" +
  ".dsh-arrow svg{width:12px;height:16px;fill:currentColor}" +
  ".dsh-win{position:relative;width:" + ITEM * VISIBLE + "px;height:122px;overflow:hidden;flex:none;margin:0 2px;" +
  "-webkit-mask-image:linear-gradient(90deg,#000 88%,transparent);mask-image:linear-gradient(90deg,#000 88%,transparent)}" +
  ".dsh-track{position:absolute;left:0;top:0;display:flex;transition:transform .6s cubic-bezier(.65,0,.35,1)}" +
  ".dsh-th{width:" + ITEM + "px;height:122px;display:flex;justify-content:center;padding-top:3px}" +
  ".dsh-th .dsh-btn{width:84px;height:116px;border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:7px;padding-top:9px;transition:background .45s}" +
  ".dsh-th .dsh-btn[aria-current]{background:rgba(255,255,255,.08);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}" +
  ".dsh-th img{width:56px;height:56px;max-width:none;border-radius:50%;object-fit:cover;box-shadow:0 0 0 3px #32324d,0 6px 10px rgba(0,0,0,.4);transition:transform .45s}" +
  ".dsh-th .dsh-btn[aria-current] img{transform:scale(1.06)}" +
  ".dsh-th span{font-size:10px;line-height:1.25;text-align:center;font-weight:600;color:#c0c0cf;max-width:80px}" +
  ".dsh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  "@container (max-width:639px){" +
  ".dsh-canvas{--dsh-ts:.7;position:relative;left:auto;top:auto;width:100%;height:100%;transform:none;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:98px 16px 14px}" +
  ".dsh-kicker{position:relative;left:auto;top:auto;margin-bottom:10px}" +
  ".dsh-arc{width:200%;height:auto;left:-5%;top:14px}" +
  ".dsh-pager{left:12px;top:146px}" +
  ".dsh-plates{position:relative;left:auto;top:auto;width:min(40vw,19.5svh);height:min(40vw,19.5svh);flex:none}" +
  ".dsh-head{position:relative;left:auto;top:auto;width:100%;height:90px;margin-top:10px;flex:none}" +
  ".dsh-hd{text-align:center}" +
  ".dsh-acts{position:relative;left:auto;top:auto;margin-top:18px;max-width:100%;flex-wrap:wrap;justify-content:center;gap:10px}" +
  ".dsh-menu{max-width:220px}" +
  ".dsh-card{position:relative;left:auto;top:auto;width:100%;max-width:420px;margin-top:12px;padding:12px 16px 14px}" +
  ".dsh-tabs{margin-bottom:10px}" +
  ".dsh-rate{height:50px;margin-bottom:10px}" +
  ".dsh-num{font-size:30px}" +
  ".dsh-badge{width:40px;height:50px}" +
  ".dsh-badge svg{left:14px;bottom:7px}" +
  ".dsh-desc,.dsh-ing{min-height:40px}" +
  ".dsh-foot{margin-top:12px}" +
  ".dsh-strip{display:none}" +
  "}" +
  "@media (prefers-reduced-motion:reduce){.dsh-track,.dsh-dot,.dsh-dot i,.dsh-th .dsh-btn,.dsh-th img{transition:none}}";

const HIDE_1 = "inset(0% 0% 0% 100%)";
const HIDE_2 = "inset(0% 100% 0% 0%)";
const SHOW = "inset(0% 0% 0% 0%)";

export function DishOrbitCarousel({ dishes, height = "100svh", kicker }: { dishes: Dish[]; height?: string; kicker?: string }) {
  const n = dishes.length;
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState("overview");

  const trackRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const segRef = useRef(0);
  const indexRef = useRef(0);
  const orbits = useRef<(HTMLDivElement | null)[]>([]);
  const heads = useRef<(HTMLDivElement | null)[]>([]);
  const bodies = useRef<(HTMLDivElement | null)[]>([]);
  const arcRef = useRef<SVGPathElement>(null);
  const arc = useRef({ a0: 0, a1: 0 });
  const shown = useRef(-1);
  const dirRef = useRef<1 | -1>(1);
  const runs = useRef<AnimationPlaybackControls[]>([]);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reducedRef = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // Fit the 960 x 540 design canvas to the root with clearance for navbar and edges.
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const fit = () => el.style.setProperty("--dsh-s", String(Math.min((el.clientWidth - 48) / 960, (el.clientHeight - 112) / 540, 1.28)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => (reducedRef.current = mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // The swap: every dish is in the DOM; Motion only moves the outgoing and incoming ones.
  useLayoutEffect(() => {
    const from = shown.current;
    const to = index;
    const parts = (i: number) => {
      const head = heads.current[i];
      return {
        orbit: orbits.current[i],
        head,
        eye: head?.querySelector(".dsh-eye") ?? null,
        t1: head?.querySelector(".dsh-t1") ?? null,
        t2: head?.querySelector(".dsh-t2") ?? null,
        body: bodies.current[i],
      };
    };
    const drawArc = () => arcRef.current?.setAttribute("d", arcPath(arc.current.a0, arc.current.a1, ORBIT_X, ORBIT_Y, ORBIT_R, 118));
    const rest = arcRest(to);
    const tint = dishes[to]?.accent ?? "transparent";
    runs.current.forEach((r) => r.stop());
    runs.current = [];
    clearTimeout(settle.current);
    const shownState = (i: number, on: boolean) => {
      const p = parts(i);
      for (const el of [p.orbit, p.body]) if (el) el.style.transform = "none";
      for (const el of [p.orbit, p.head, p.body]) if (el) Object.assign(el.style, { opacity: on ? "1" : "0", visibility: on ? "visible" : "hidden" });
      if (on) {
        for (const el of [p.t1, p.t2] as (HTMLElement | null)[]) if (el) el.style.clipPath = SHOW;
        if (p.eye) Object.assign((p.eye as HTMLElement).style, { opacity: "1", transform: "none" });
        if (p.body) for (const c of Array.from(p.body.children) as HTMLElement[]) Object.assign(c.style, { opacity: "1", transform: "none" });
      }
    };
    // Lay everything out at rest: only the dish we are leaving (or arriving at, the first time) is visible.
    const base = from === -1 || from === to || reducedRef.current ? to : from;
    for (let i = 0; i < n; i++) shownState(i, i === base);
    // The resting state for `to`. Applied straight away when there is nothing to animate, and
    // again once the swap has had time to finish, so an interrupted or skipped animation can
    // never leave the active dish's title or card hidden.
    const finalize = () => {
      runs.current.forEach((r) => r.stop());
      runs.current = [];
      for (let i = 0; i < n; i++) shownState(i, i === to);
      arc.current.a0 = rest[0];
      arc.current.a1 = rest[1];
      drawArc();
      if (arcRef.current) arcRef.current.style.fill = tint;
    };
    if (base === to) {
      finalize();
      shown.current = to;
      return;
    }
    settle.current = setTimeout(finalize, 1700);
    const a = parts(from);
    const b = parts(to);
    const d = dirRef.current;
    const ease = { in: [0.55, 0, 1, 0.45] as const, out: [0.22, 1, 0.36, 1] as const };
    const run = (r: AnimationPlaybackControls) => runs.current.push(r);
    const show = (el: Element | null | undefined) => { if (el) Object.assign((el as HTMLElement).style, { visibility: "visible" }); };

    // plate: out over the top on the orbit, the next one swings in from the far side
    if (a.orbit) run(animate(a.orbit, { rotate: SWING * d, opacity: [1, 1, 0] }, { duration: 0.62, ease: ease.in, times: [0, 0.98, 1] }));
    if (b.orbit) {
      show(b.orbit);
      Object.assign(b.orbit.style, { opacity: "1", transform: `rotate(${-SWING * d}deg)` });
      run(animate(b.orbit, { rotate: [-SWING * d, 0], opacity: [1, 1] }, { duration: 0.95, delay: 0.3, ease: ease.out }));
    }
    // title: thin line clips away to the right, heavy line to the left, then the next wipes in
    if (a.t1) run(animate(a.t1, { clipPath: HIDE_1 }, { duration: 0.42, ease: ease.in }));
    if (a.t2) run(animate(a.t2, { clipPath: HIDE_2 }, { duration: 0.42, delay: 0.06, ease: ease.in }));
    if (a.eye) run(animate(a.eye, { opacity: 0 }, { duration: 0.25 }));
    if (a.head) run(animate(a.head, { opacity: 0 }, { duration: 0.01, delay: 0.5 }));
    if (b.head) {
      if (b.t1) (b.t1 as HTMLElement).style.clipPath = HIDE_1;
      if (b.t2) (b.t2 as HTMLElement).style.clipPath = HIDE_2;
      if (b.eye) (b.eye as HTMLElement).style.opacity = "0";
      Object.assign(b.head.style, { visibility: "visible", opacity: "0" });
      run(animate(b.head, { opacity: [0, 1] }, { duration: 0.01, delay: 0.5 }));
      if (b.eye) run(animate(b.eye, { opacity: [0, 1], y: [6, 0] }, { duration: 0.4, delay: 0.55, ease: ease.out }));
      if (b.t1) run(animate(b.t1, { clipPath: [HIDE_1, SHOW] }, { duration: 0.7, delay: 0.55, ease: ease.out }));
      if (b.t2) run(animate(b.t2, { clipPath: [HIDE_2, SHOW] }, { duration: 0.7, delay: 0.62, ease: ease.out }));
    }
    // card: cross-fade, the incoming rows rise in turn
    if (a.body) run(animate(a.body, { opacity: 0, y: -6 }, { duration: 0.3, delay: 0.05, ease: ease.in }));
    if (b.body) {
      const rows = Array.from(b.body.children) as HTMLElement[];
      rows.forEach((r) => (r.style.opacity = "0"));
      Object.assign(b.body.style, { visibility: "visible", opacity: "0" });
      run(animate(b.body, { opacity: [0, 1] }, { duration: 0.01, delay: 0.4 }));
      run(animate(rows, { opacity: [0, 1], y: [10, 0] }, { duration: 0.5, delay: stagger(0.06, { startDelay: 0.4 }), ease: ease.out }));
    }
    // the band stretches along the orbit with the plates, then settles into the next dish's span, morphing colour
    run(animate(arc.current, { a0: ARC_SWEEP[0], a1: ARC_SWEEP[1] }, { duration: 0.6, ease: [0.45, 0, 0.55, 1], onUpdate: drawArc }));
    run(animate(arc.current, { a0: rest[0], a1: rest[1] }, { duration: 0.85, delay: 0.6, ease: ease.out, onUpdate: drawArc }));
    if (arcRef.current) run(animate(arcRef.current, { fill: tint }, { duration: 1.1, delay: 0.1 }));
    shown.current = to;
  }, [index, n, dishes]);

  useEffect(() => () => {
    runs.current.forEach((r) => r.stop());
    clearTimeout(settle.current);
  }, []);

  const select = (next: number, dir: 1 | -1) => {
    if (next === indexRef.current) return;
    dirRef.current = dir;
    indexRef.current = next;
    setIndex(next);
  };

  // The page scroll drives the dish: the stage pins, one stretch of scroll per dish.
  const steps = Math.max(0, n - 1);
  const { scrollYProgress } = useScroll({ target: trackRef, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (steps < 1) return;
    const seg = Math.round(v * steps);
    if (seg === segRef.current) return;
    const dir = seg > segRef.current ? 1 : -1;
    segRef.current = seg;
    select(wrapIndex(seg, n), dir);
  });

  // Buttons, keys and swipes jump to a dish and move the scroll to its stretch.
  const go = (to: number, dir?: 1 | -1) => {
    if (n < 2) return;
    const next = wrapIndex(to, n);
    if (next === index) return;
    const track = trackRef.current;
    const root = rootRef.current;
    if (track && root) {
      const top = track.getBoundingClientRect().top + window.scrollY;
      const travel = track.offsetHeight - root.offsetHeight;
      const y = window.scrollY;
      if (y >= top - 1 && y <= top + travel + 1) {
        segRef.current = next;
        window.scrollTo({ top: top + (travel * next) / steps, behavior: "instant" });
      }
    }
    select(next, dir ?? stepDirection(index, next, n));
  };
  const step = (d: 1 | -1) => go(index + d, d);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y) * 1.4) step(dx < 0 ? 1 : -1);
  };

  const start = stripStart(index, n, VISIBLE);
  const dish = dishes[index];

  return (
    <div ref={trackRef} className="dsh-trk" style={{ height: `calc(${height} * ${1 + steps * SCROLL_PER_DISH})` }}>
      <div
        ref={rootRef}
        className="dsh-root"
        style={{ height }}
        role="region"
        aria-roledescription="carousel"
        aria-label="Top rated dishes"
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <style>{CSS}</style>
        <div className="dsh-canvas">
          <svg className="dsh-arc" viewBox="0 0 960 540" aria-hidden="true">
            <path ref={arcRef} style={{ opacity: 0.22 }} />
          </svg>

          {kicker && <p className="dsh-kicker">{kicker}</p>}

          <div className="dsh-pager" role="tablist" aria-label="Choose a dish">
            {dishes.map((d, i) => (
              <button key={i} type="button" role="tab" className="dsh-btn dsh-dot" aria-selected={i === index}
                aria-current={i === index ? "true" : undefined} aria-label={d.label} onClick={() => go(i)}>
                <i />
              </button>
            ))}
          </div>

          <div className="dsh-plates" onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })} onPointerUp={onPointerUp} onPointerCancel={() => (swipe.current = null)}>
            {dishes.map((d, i) => (
              <div key={i} ref={(el) => { orbits.current[i] = el; }} className="dsh-orbit" aria-hidden={i !== index}>
                <div className="dsh-plate">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.image} alt={d.alt} width={245} height={245} draggable={false} />
                </div>
              </div>
            ))}
          </div>

          <div className="dsh-head" aria-live="polite">
            {dishes.map((d, i) => (
              <div key={i} ref={(el) => { heads.current[i] = el; }} className="dsh-hd" aria-hidden={i !== index}>
                <p className="dsh-eye">{d.eyebrow ?? `#${i + 1} most loved dish`}</p>
                <h3 style={{ margin: 0, font: "inherit" }}>
                  <span className="dsh-t1" style={{ fontSize: `calc(${fitSize(d.title.length, 46, 324, 0.56)}px * var(--dsh-ts, 1))` }}>{d.title}</span>
                  <span className="dsh-t2" style={{ fontSize: `calc(${fitSize(d.subtitle.length, 52, 320, 0.64)}px * var(--dsh-ts, 1))` }}>{d.subtitle}</span>
                </h3>
              </div>
            ))}
          </div>

          {dish && (
            <div className="dsh-acts">
              <Link href={dish.href} className="dsh-order">Order now</Link>
              <Link href={dish.href} className="dsh-menu"><span className="min-w-0 truncate">{dish.restaurant} menu</span></Link>
            </div>
          )}

          <div className="dsh-card">
            <div className="dsh-tabs" role="tablist" aria-label="Dish details">
              {["overview", "ingredients"].map((t) => (
                <button key={t} type="button" role="tab" className="dsh-btn dsh-tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                  {t === "overview" ? "Overview" : "Ingredients"}
                </button>
              ))}
            </div>
            <div className="dsh-bodies">
              {dishes.map((d, i) => (
                <div key={i} ref={(el) => { bodies.current[i] = el; }} className="dsh-body" aria-hidden={i !== index}>
                  <div className="dsh-rate">
                    <div className="dsh-badge" style={{ background: d.accent }}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6 6.6.8-4.9 4.6 1.3 6.6L12 17.2l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" /></svg>
                    </div>
                    <span className="dsh-num" aria-label={`Rated ${d.rating.toFixed(1)} out of 5`}>{d.rating.toFixed(1)}</span>
                  </div>
                  <p className="dsh-chef">{d.restaurant}</p>
                  <p className="dsh-kit">{d.reviews} reviews</p>
                  {tab === "overview" || !d.ingredients.length ? (
                    <p className="dsh-desc">{d.description}</p>
                  ) : (
                    <ul className="dsh-ing">{d.ingredients.map((x) => <li key={x}>{x}</li>)}</ul>
                  )}
                  <div className="dsh-foot">
                    <span>From</span>
                    <span className="dsh-price">{d.price}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="dsh-strip">
            <button type="button" className="dsh-btn dsh-arrow" aria-label="Previous dish" onClick={() => step(-1)}>
              <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M11 0v16L0 8z" /></svg>
            </button>
            <div className="dsh-win">
              <div className="dsh-track" style={{ transform: `translateX(${-start * ITEM}px)` }}>
                {dishes.map((d, i) => (
                  <div key={i} className="dsh-th">
                    <button type="button" className="dsh-btn" aria-current={i === index ? "true" : undefined} onClick={() => go(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d.image} alt="" width={56} height={56} draggable={false} />
                      <span>{d.label}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <button type="button" className="dsh-btn dsh-arrow" aria-label="Next dish" onClick={() => step(1)}>
              <svg viewBox="0 0 12 16" aria-hidden="true"><path d="M1 0v16l11-8z" /></svg>
            </button>
          </div>
        </div>
        <p className="dsh-sr" aria-live="polite">{dish ? `Dish ${index + 1} of ${n}: ${dish.label}` : ""}</p>
      </div>
    </div>
  );
}
