"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { formatINR } from "@/lib/format";
import { DETAIL, FUSION, NICHE_PRODUCTS, wallFor } from "./wallConfig";
import styles from "./wall.module.css";

const pad = (n) => String(n).padStart(2, "0");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// One continuous camera move into a niche and back.
const DUR = 1500;
const EASE = "cubic-bezier(.62,0,.22,1)";

const isMobile = () => window.innerHeight > window.innerWidth * 1.05 || window.innerWidth <= 760;
// The wall photograph and its geometry for this screen (see wallFor).
const geo = () => wallFor(isMobile());

// Where the wall sits on screen: cover, keeping every niche on a phone and trimming the water on wide screens.
function fitWall() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = isMobile();
  const G = geo();
  let s = Math.max(vw / G.iw, vh / G.ih);
  let fade = 0;
  // The wide wall on a phone (no portrait photograph): keep every niche in view.
  if (mobile && G.iw > G.ih && G.iw * s > vw * 1.1) s = (vw * 1.1) / G.iw;
  // The tall wall on a phone: its row of niches spans the screen, the stone rises above it and the copy
  // sits over its water, as on the reference.
  const portrait = mobile && G.ih > G.iw;
  if (portrait) s = (vw * 1.1) / G.iw;
  const w = G.iw * s;
  const h = G.ih * s;
  const x = (vw - w) / 2;
  if (portrait) {
    const y = h < vh ? Math.max(0, vh - h - 34) : (vh - h) * 0.35;
    return { x, y, w, h, fade: y > 0 ? 10 : 0, mobile };
  }
  let y;
  if (h < vh) {
    // Shorter than the screen: sit a little above the middle and melt the top edge into the dark.
    y = mobile ? (vh - h) * 0.42 : vh - h;
    fade = Math.min(18, ((vh - h) / h) * 40 + 8);
  } else {
    y = mobile ? (vh - h) / 2 : (vh - h) * 0.3;
  }
  return { x, y, w, h, fade, mobile };
}

// Where a close-up sits: it covers the screen on desktop. On phones it fills the top half, with the
// bottle (about 60% down the close-up) a quarter of the way down the screen, above the sheet.
function fitDetail() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if (isMobile()) {
    const h = vh * 0.55;
    const w = (DETAIL.iw / DETAIL.ih) * h;
    return { x: (vw - w) / 2, y: vh * 0.27 - h * 0.6, w, h };
  }
  const s = Math.max(vw / DETAIL.iw, vh / DETAIL.ih);
  const w = DETAIL.iw * s;
  const h = DETAIL.ih * s;
  return { x: (vw - w) / 2, y: (vh - h) / 2, w, h };
}

// Where the fusion draws the bottle: centre x, floor y and height, as fractions of the screen.
const fusionView = () => (isMobile() ? { x: 0.5, y: 0.47, b: 0.34 } : { x: 0.58, y: 0.885, b: 0.6 });

// The camera move for a fusion niche: the wall grows until its bottle stands exactly where the fusion will draw it.
function fusionAim(i) {
  const W = fitWall();
  const P = fusionView();
  const f = FUSION[i];
  const [cx, floor, h] = geo().bottle[i];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const k = (P.b * (f.tall || 1) * vh) / (h * W.h);
  const tx = P.x * vw - W.x - k * cx * W.w;
  const ty = P.y * vh - W.y - k * floor * W.h;
  return `translate(${tx}px,${ty}px) scale(${k})`;
}

const FUSION_EASE = "cubic-bezier(.62,.03,.18,1)";

const placeStyle = (r) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });

// The camera move: the wall grows until its crop fills the close-up's box, and the close-up starts as
// exactly that crop on the wall, so both are the same picture all the way.
function moves(i) {
  const W = fitWall();
  const D = fitDetail();
  const c = geo().crop[i];
  const k = D.w / (c[2] * W.w);
  const cx = W.x + c[0] * W.w;
  const cy = W.y + c[1] * W.h;
  const wt = [D.x - W.x - k * (cx - W.x), D.y - W.y - k * (cy - W.y)];
  const dt = [cx - D.x, cy - D.y];
  return {
    wallEnd: `translate(${wt[0]}px,${wt[1]}px) scale(${k})`,
    detailStart: `translate(${dt[0]}px,${dt[1]}px) scale(${1 / k})`,
  };
}

// "The Discovery Set" -> "The Discovery" + italic "Set"; one-word names get their second half in italic,
// the way the house sets its names ("Loc" + "ken").
function SplitName({ name }) {
  const words = name.split(" ");
  if (words.length > 1) {
    const last = words.pop();
    return (
      <>
        {words.join(" ")} <em>{last}</em>
      </>
    );
  }
  const cut = Math.ceil(name.length / 2);
  return (
    <>
      {name.slice(0, cut)}
      <em>{name.slice(cut)}</em>
    </>
  );
}

export default function FragranceWall({ products }) {
  const { addToCart } = useCart();
  const { showToast } = useToast();

  // One entry per niche, in wall order; the index is shared with the wall and close-up geometry.
  const items = NICHE_PRODUCTS.map((n) => ({ ...n, product: products.find((p) => p.slug === n.slug) }));

  const rootRef = useRef(null);
  const wallLayerRef = useRef(null);
  const wallPlateRef = useRef(null);
  const wallImgRef = useRef(null);
  const sharpRef = useRef(null);
  const detailLayerRef = useRef(null);
  const detailPlateRef = useRef(null);
  const detailImgRef = useRef(null);
  const shadeRef = useRef(null);
  const fxRef = useRef(null);
  const state = useRef({ lit: -1, current: -1, busy: false });
  // The fusion view is made once, when the wall is first touched, and kept; a click only tells it which niche.
  const fx = useRef({ up: false, set: -1, want: -1, landed: false, live: false, lite: false, watch: 0, again: 0 });
  const decoded = useRef(new Map());

  const [layout, setLayout] = useState(null);
  const [ready, setReady] = useState(false);
  const [lit, setLit] = useState(-1);
  const [current, setCurrent] = useState(-1);
  const [sheetIndex, setSheetIndex] = useState(-1);
  const [sheetShown, setSheetShown] = useState(false);
  const [added, setAdded] = useState(false);
  const [fusionOn, setFusionOn] = useState(false);
  const [fxReady, setFxReady] = useState(false);
  const [covered, setCovered] = useState(false);
  const [tiersLit, setTiersLit] = useState(-1);

  const total = items.length;
  const accent = items[lit >= 0 ? lit : current >= 0 ? current : 0]?.accent;

  // ---------- layout ----------
  const doLayout = useCallback(() => {
    const W = fitWall();
    const D = fitDetail();
    setLayout({ W, D });
    const plate = wallPlateRef.current;
    if (plate && state.current.lit >= 0) aim(state.current.lit);
    // In a fusion niche the wall must keep its bottle where the fusion draws it.
    const cur = state.current.current;
    if (plate && cur >= 0 && FUSION[cur] && !state.current.busy) {
      plate.getAnimations().forEach((a) => a.cancel());
      plate.style.transform = fusionAim(cur);
    }
  }, []);

  // ---------- the fusion ----------
  const post = (m) => fxRef.current?.contentWindow?.postMessage(m, window.location.origin);
  const fxLoad = (p, extra = "") => {
    const f = fx.current;
    f.up = false;
    f.set = -1;
    f.live = true;
    if (fxRef.current) fxRef.current.src = `/fusion/fusion.html?embed&niche&v=89&p=${p}${extra}`;
  };
  const fxBoot = (p) => {
    if (!fx.current.live) fxLoad(p, fx.current.lite ? "&r=1" : "");
  };
  // Played and nothing moved, or the graphics memory ran out: the view is made afresh, lighter, twice at most;
  // after that the niche simply stays as the zoomed wall.
  function fxStuck() {
    const f = fx.current;
    if (document.hidden) {
      f.watch = setTimeout(fxStuck, 6000);
      return;
    }
    if (f.want < 0) return;
    setFxReady(false);
    if (f.again > 1) return;
    f.again += 1;
    f.lite = true;
    fxLoad(f.want, `&r=${f.again}`);
  }
  function fxPlay() {
    const f = fx.current;
    if (f.landed && f.want >= 0 && f.set === f.want) {
      setFxReady(true);
      post({ type: "fusion-play" });
      clearTimeout(f.watch);
      f.watch = setTimeout(fxStuck, 6000);
    }
  }
  function fxAsk(p) {
    const f = fx.current;
    f.want = p;
    f.set = -1;
    setFxReady(false);
    setTiersLit(-1);
    if (f.up) post({ type: "fusion-niche", i: p });
    else fxBoot(p);
  }

  useEffect(() => {
    function onMessage(e) {
      if (!fxRef.current || e.source !== fxRef.current.contentWindow || !e.data) return;
      const f = fx.current;
      const { type } = e.data;
      if (type === "fusion-ready") {
        f.up = true;
        if (f.want >= 0) post({ type: "fusion-niche", i: f.want });
      }
      if (type === "fusion-set") {
        f.set = e.data.i;
        fxPlay();
      }
      if (type === "fusion-alive") clearTimeout(f.watch);
      // The rings of notes arrive one by one: top, heart, base. Each lights its row in the sheet.
      if (type === "fusion-tier" && f.want >= 0) setTiersLit((t) => Math.max(t, e.data.i));
      if (type === "fusion-lost") {
        clearTimeout(f.watch);
        if (f.want >= 0) fxStuck();
        else {
          f.live = f.up = false;
          f.lite = true;
          f.set = -1;
          if (fxRef.current) fxRef.current.src = "about:blank";
        }
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Touching a fusion niche wakes the 3D view and, once it is up, readies that perfume.
  function prepare(i) {
    const f = FUSION[i];
    if (!f) return;
    fxBoot(f.p);
    if (fx.current.up && state.current.current < 0) {
      fx.current.set = -1;
      post({ type: "fusion-niche", i: f.p });
    }
  }

  useEffect(() => {
    // The wall is placed from the window size, so the first layout runs on the first frame.
    let raf = requestAnimationFrame(doLayout);
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(doLayout);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, [doLayout]);

  const preload = useCallback(
    (i) => {
      const src = DETAIL.items[i]?.src;
      if (!src) return Promise.resolve();
      if (!decoded.current.has(src)) {
        const im = new window.Image();
        im.src = src;
        decoded.current.set(src, im.decode().catch(() => {}));
      }
      return decoded.current.get(src);
    },
    []
  );

  // The selected niche's own light grows: a brighter copy of the same photograph, revealed through a soft
  // tall ellipse around the niche and its reflection; the rest of the wall settles a little.
  function aim(i) {
    const G = geo();
    const r = G.niche[i];
    const reach = G.reach[i];
    const cx = r[0] + r[2] / 2;
    const cy = (r[1] + reach) / 2;
    const s = wallPlateRef.current?.style;
    if (!s) return;
    s.setProperty("--cx", `${cx * 100}%`);
    s.setProperty("--cy", `${cy * 100}%`);
    s.setProperty("--rx", `${r[2] * 100 * 0.78}%`);
    s.setProperty("--ry", `${(reach - r[1]) * 100 * 0.62}%`);
  }

  const light = useCallback(
    (i) => {
      const st = state.current;
      if (st.busy || st.current >= 0) return;
      st.lit = i;
      aim(i);
      setLit(i);
      preload(i);
    },
    [preload]
  );

  const unlight = useCallback(() => {
    const st = state.current;
    if (st.busy || st.current >= 0) return;
    st.lit = -1;
    setLit(-1);
  }, []);

  const cancelAll = () =>
    [wallPlateRef, detailPlateRef, detailLayerRef, shadeRef, sharpRef].forEach((r) => r.current?.getAnimations().forEach((a) => a.cancel()));

  // The wall photograph holds a niche in only a few hundred pixels, so a zoom on it alone goes soft.
  // For a fusion niche the close-up of that niche rides on the wall, at its own crop, and fades in as
  // the camera comes in: the picture stays sharp all the way to the fusion. The close-up's bottle sits a
  // touch apart from the wall's, so the swap happens early, while the niche is still small.
  const sharpen = (i) => {
    const el = sharpRef.current;
    const c = geo().crop[i];
    if (!el.src.endsWith(DETAIL.items[i].src)) el.src = DETAIL.items[i].src;
    Object.assign(el.style, { left: `${c[0] * 100}%`, top: `${c[1] * 100}%`, width: `${c[2] * 100}%`, height: `${c[3] * 100}%` });
  };

  const enter = useCallback(
    async (i, instant = false) => {
      const st = state.current;
      if (st.busy || st.current === i) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (st.lit !== i) {
        light(i);
        // A tap shows the light before travelling.
        if (!instant) await wait(380);
      }
      st.busy = true;
      setSheetIndex(i);
      setSheetShown(false);
      if (FUSION[i]) {
        // Fusion niche: the wall itself carries the camera, then the fusion takes over in the same place.
        const f = fx.current;
        st.current = i;
        setCurrent(i);
        setFusionOn(true);
        window.history.replaceState(null, "", `${window.location.pathname}#${pad(i + 1)}`);
        f.landed = false;
        f.again = 0;
        fxAsk(FUSION[i].p);
        const T = fusionAim(i);
        sharpen(i);
        await Promise.race([preload(i), wait(400)]);
        if (instant || reduce) {
          wallPlateRef.current.style.transform = T;
          sharpRef.current.style.opacity = 1;
          f.landed = true;
          fxPlay();
        } else {
          // The fusion starts as the zoom comes to rest.
          setTimeout(() => {
            if (st.current === i) {
              f.landed = true;
              fxPlay();
            }
          }, 950);
          const a = wallPlateRef.current.animate([{ transform: "none" }, { transform: T }], {
            duration: 1250,
            easing: FUSION_EASE,
            fill: "forwards",
          });
          shadeRef.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], {
            duration: 1250,
            easing: "ease-out",
            fill: "forwards",
          });
          sharpRef.current.animate([{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1 }], {
            duration: 1250,
            easing: "ease-in-out",
            fill: "forwards",
          });
          await a.finished;
          sharpRef.current.style.opacity = 1;
        }
        shadeRef.current.style.opacity = 1;
        requestAnimationFrame(() => setSheetShown(true));
        st.busy = false;
        return;
      }
      const D = fitDetail();
      Object.assign(detailPlateRef.current.style, placeStyle(D));
      detailImgRef.current.src = DETAIL.items[i].src;
      await Promise.race([preload(i), wait(2500)]);
      try {
        await detailImgRef.current.decode();
      } catch {}
      st.current = i;
      setCurrent(i);
      window.history.replaceState(null, "", `${window.location.pathname}#${pad(i + 1)}`);
      const m = moves(i);
      if (instant || reduce) {
        wallLayerRef.current.style.opacity = 0;
      } else {
        const opts = { duration: DUR, easing: EASE, fill: "forwards" };
        const a = wallPlateRef.current.animate([{ transform: "none" }, { transform: m.wallEnd }], opts);
        detailPlateRef.current.animate([{ transform: m.detailStart }, { transform: "none" }], opts);
        detailLayerRef.current.animate(
          [{ opacity: 0 }, { opacity: 0, offset: 0.1 }, { opacity: 1, offset: 0.62 }, { opacity: 1 }],
          { duration: DUR, easing: "ease-in-out", fill: "forwards" }
        );
        shadeRef.current.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1 }], {
          duration: DUR,
          easing: "ease-out",
          fill: "forwards",
        });
        await a.finished;
        wallLayerRef.current.style.opacity = 0;
      }
      detailLayerRef.current.style.opacity = 1;
      shadeRef.current.style.opacity = 1;
      requestAnimationFrame(() => setSheetShown(true));
      st.busy = false;
    },
    // The fusion helpers only read refs and call state setters, so they need not be dependencies.
    [light, preload] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const back = useCallback(async () => {
    const st = state.current;
    if (st.busy || st.current < 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    st.busy = true;
    const i = st.current;
    setSheetShown(false);
    if (FUSION[i]) {
      const f = fx.current;
      clearTimeout(f.watch);
      f.want = -1;
      f.again = 0;
      setFxReady(false);
      await wait(reduce ? 0 : 280);
      post({ type: "fusion-pause" });
      const T = fusionAim(i);
      cancelAll();
      if (!reduce) {
        const a = wallPlateRef.current.animate([{ transform: T }, { transform: "none" }], {
          duration: 1100,
          easing: FUSION_EASE,
          fill: "forwards",
        });
        shadeRef.current.animate([{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], { duration: 1100, fill: "forwards" });
        sharpRef.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], {
          duration: 1100,
          easing: "ease-in-out",
          fill: "forwards",
        });
        await a.finished;
      }
      cancelAll();
      sharpRef.current.style.opacity = 0;
      wallPlateRef.current.style.transform = "";
      shadeRef.current.style.opacity = 0;
      st.current = -1;
      setCurrent(-1);
      setSheetIndex(-1);
      setFusionOn(false);
      setTiersLit(-1);
      window.history.replaceState(null, "", window.location.pathname);
      st.busy = false;
      const hovering = wallPlateRef.current?.matches(":hover");
      if (isMobile() || !hovering) {
        await wait(500);
        unlight();
      } else {
        light(i);
      }
      return;
    }
    await wait(reduce ? 0 : 200);
    const m = moves(i);
    wallLayerRef.current.style.opacity = 1;
    if (!reduce) {
      cancelAll();
      const opts = { duration: DUR * 0.9, easing: EASE, fill: "forwards" };
      const a = wallPlateRef.current.animate([{ transform: m.wallEnd }, { transform: "none" }], opts);
      detailPlateRef.current.animate([{ transform: "none" }, { transform: m.detailStart }], opts);
      detailLayerRef.current.animate(
        [{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0, offset: 0.88 }, { opacity: 0 }],
        { duration: DUR * 0.9, easing: "ease-in-out", fill: "forwards" }
      );
      shadeRef.current.animate([{ opacity: 1 }, { opacity: 0, offset: 0.45 }, { opacity: 0 }], {
        duration: DUR * 0.9,
        fill: "forwards",
      });
      await a.finished;
    }
    cancelAll();
    detailLayerRef.current.style.opacity = 0;
    shadeRef.current.style.opacity = 0;
    st.current = -1;
    setCurrent(-1);
    setSheetIndex(-1);
    window.history.replaceState(null, "", window.location.pathname);
    st.busy = false;
    const hovering = wallPlateRef.current?.matches(":hover");
    if (isMobile() || !hovering) {
      await wait(500);
      unlight();
    } else {
      light(i);
    }
  }, [light, unlight]);

  const step = useCallback(
    async (d) => {
      const st = state.current;
      if (st.busy || st.current < 0) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const i = (st.current + d + total) % total;
      if (FUSION[st.current] && FUSION[i]) {
        // From one fusion niche to the next: a short black cover while the wall and the fusion change perfume.
        st.busy = true;
        setSheetShown(false);
        setCovered(true);
        await wait(reduce ? 0 : 360);
        setFxReady(false);
        wallPlateRef.current.getAnimations().forEach((a) => a.cancel());
        wallPlateRef.current.style.transform = fusionAim(i);
        sharpen(i);
        st.lit = st.current = i;
        aim(i);
        setLit(i);
        setCurrent(i);
        setSheetIndex(i);
        window.history.replaceState(null, "", `${window.location.pathname}#${pad(i + 1)}`);
        fx.current.landed = true;
        fxAsk(FUSION[i].p);
        await wait(60);
        setCovered(false);
        requestAnimationFrame(() => setSheetShown(true));
        st.busy = false;
        return;
      }
      if (!!FUSION[st.current] !== !!FUSION[i]) {
        // Between a fusion niche and a close-up: back to the wall, then into the next one.
        await back();
        await enter(i);
        return;
      }
      st.busy = true;
      setSheetShown(false);
      const loading = preload(i);
      await detailLayerRef.current.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: reduce ? 1 : 360,
        easing: "ease-in",
        fill: "forwards",
      }).finished;
      await Promise.race([loading, wait(2500)]);
      detailImgRef.current.src = DETAIL.items[i].src;
      try {
        await detailImgRef.current.decode();
      } catch {}
      st.lit = st.current = i;
      aim(i);
      setLit(i);
      setCurrent(i);
      setSheetIndex(i);
      window.history.replaceState(null, "", `${window.location.pathname}#${pad(i + 1)}`);
      detailLayerRef.current.getAnimations().forEach((a) => a.cancel());
      detailLayerRef.current.style.opacity = 1;
      detailLayerRef.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : 560, easing: "ease-out" });
      requestAnimationFrame(() => setSheetShown(true));
      st.busy = false;
    },
    [preload, total, back, enter] // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Keyboard: Escape returns to the wall, arrows move between fragrances.
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") back();
      if (state.current.current >= 0 && e.key === "ArrowRight") step(1);
      if (state.current.current >= 0 && e.key === "ArrowLeft") step(-1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, step]);

  // Once the wall is in: show it, honour a deep link like #02, and warm the close-ups quietly.
  useEffect(() => {
    const img = wallImgRef.current;
    if (!img) return;
    let cancelled = false;
    img
      .decode()
      .catch(() => {})
      .then(() => {
        if (cancelled) return;
        setReady(true);
        const deep = /^#0([1-9])$/.exec(window.location.hash);
        if (deep && +deep[1] <= total) enter(+deep[1] - 1, true);
        const go = () => items.forEach((_, i) => preload(i));
        if ("requestIdleCallback" in window) window.requestIdleCallback(go, { timeout: 2500 });
        else setTimeout(go, 1200);
      });
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The bottle itself flies to the bag along an arc.
  function fly(fromEl, src) {
    const target = document.querySelector('[aria-label="Open menu"]')?.getBoundingClientRect();
    if (!target) return Promise.resolve();
    const a = fromEl.getBoundingClientRect();
    const im = document.createElement("img");
    im.src = src;
    im.className = styles.flyer;
    const w = 64;
    const h = 88;
    const x0 = a.left + a.width / 2 - w / 2;
    const y0 = a.top + a.height / 2 - h / 2;
    const x1 = target.left + target.width / 2 - w / 2;
    const y1 = target.top + target.height / 2 - h / 2;
    Object.assign(im.style, { left: `${x0}px`, top: `${y0}px`, width: `${w}px`, height: `${h}px` });
    document.body.appendChild(im);
    const dx = x1 - x0;
    const dy = y1 - y0;
    const lift = Math.min(160, Math.abs(dy) * 0.5 + 60);
    const frames = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const e = t * t * (3 - 2 * t);
      frames.push({
        transform: `translate(${dx * e}px,${dy * e - Math.sin(Math.PI * t) * lift}px) scale(${1 - 0.78 * e})`,
        opacity: t > 0.9 ? 1 - (t - 0.9) * 10 : 1,
      });
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return im
      .animate(frames, { duration: reduce ? 1 : 900, easing: "cubic-bezier(.45,0,.25,1)" })
      .finished.then(() => im.remove());
  }

  async function handleAdd(e) {
    const item = items[sheetIndex];
    if (!item) return;
    const { product } = item;
    const size = product.sizes?.[product.sizes.length - 1];
    if (!size) return;
    const btn = e.currentTarget;
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
    await fly(btn, DETAIL.items[sheetIndex].thumb || product.cardImage || product.images?.[0]);
    addToCart(product, size, 1);
    showToast(`${product.name} added to your bag`);
  }

  const W = layout?.W;
  const G = wallFor(!!W?.mobile);
  const hint = lit >= 0 ? items[lit] : null;
  const sheet = sheetIndex >= 0 ? items[sheetIndex] : null;

  const rootClass = [
    styles.world,
    ready ? styles.ready : "",
    lit >= 0 ? styles.lit : "",
    current >= 0 ? styles.inDetail : "",
    fusionOn ? styles.fusionOn : "",
    fusionOn && !fxReady ? styles.fxWaiting : "",
    covered ? styles.covered : "",
  ].join(" ");

  return (
    <section
      ref={rootRef}
      className={rootClass}
      style={accent ? { "--accent": accent } : undefined}
      aria-label={`${total} Feminista fragrances, each in its own niche`}
    >
      <div ref={wallLayerRef} className={styles.layer}>
        <div
          ref={wallPlateRef}
          className={styles.plate}
          style={W ? { ...placeStyle(W), "--fade": `${W.fade}%` } : undefined}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") unlight();
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={wallImgRef}
            className={styles.wall}
            src={G.src}
            alt="Locken, Vers, Fresca and the Discovery Set, each lit in its own niche in a dark stone wall above still water"
            decoding="async"
            fetchPriority="high"
            draggable={false}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.glow} src={G.src} alt="" aria-hidden="true" decoding="async" draggable={false} />
          <div className={styles.dim} aria-hidden="true" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={sharpRef} className={styles.sharp} alt="" aria-hidden="true" decoding="async" draggable={false} />
          <div className={styles.zones} role="group" aria-label="Choose a fragrance">
            {items.map((n, i) => {
              if (!n.product) return null;
              const r = G.niche[i];
              const size = n.product.sizes?.[n.product.sizes.length - 1];
              return (
                <button
                  key={n.slug}
                  type="button"
                  className={`${styles.zone} ${lit === i ? styles.zoneOn : ""}`}
                  style={{ left: `${r[0] * 100}%`, top: `${r[1] * 100}%`, width: `${r[2] * 100}%`, height: `${r[3] * 100}%` }}
                  onPointerEnter={(e) => {
                    prepare(i);
                    if (e.pointerType === "mouse") light(i);
                  }}
                  onTouchStart={() => prepare(i)}
                  onFocus={() => {
                    prepare(i);
                    light(i);
                  }}
                  onClick={() => enter(i)}
                  tabIndex={current >= 0 ? -1 : 0}
                  aria-label={`${n.product.name}, N°${pad(i + 1)}. Come closer`}
                >
                  <span className={styles.tag}>
                    <b>{n.product.name}</b>
                    <i>
                      N°{pad(i + 1)}
                      {size ? ` · ${formatINR(size.price)}` : ""}
                    </i>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div ref={detailLayerRef} className={styles.detailLayer} aria-hidden={current < 0}>
        <div ref={detailPlateRef} className={styles.detailPlate}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={detailImgRef}
            className={styles.detail}
            alt={sheet ? `${sheet.product.name}, alone in its lit niche` : ""}
            decoding="async"
            draggable={false}
          />
          {/* The bottle in the close-up opens its product page. */}
          {sheet && current >= 0 && (
            <Link
              href={`/fragrances/${sheet.product.slug}`}
              className={styles.bottleLink}
              aria-label={`View ${sheet.product.name}`}
              tabIndex={-1}
            />
          )}
        </div>
      </div>

      <div className={styles.fall} aria-hidden="true" />
      <iframe
        ref={fxRef}
        className={`${styles.fx} ${fxReady ? styles.fxReady : ""}`}
        title="The fusion: every note of the perfume flowing into its bottle"
        tabIndex={-1}
        aria-hidden={!fusionOn}
      />
      {/* In a fusion niche the bottle, drawn by the fusion, opens its product page. */}
      {fusionOn && sheet && (
        <Link href={`/fragrances/${sheet.product.slug}`} className={styles.fxBottle} aria-label={`View ${sheet.product.name}`} tabIndex={-1} />
      )}

      <div ref={shadeRef} className={styles.shade} aria-hidden="true" />
      <div className={styles.cover} aria-hidden="true" />

      <div className={styles.intro}>
        <span className={styles.eyebrow}>Maison de parfum · The Signature Collection</span>
        <h1 className={styles.introTitle}>
          Her, in three <em>acts</em>
        </h1>
        <p className={styles.lede}>Eaux de parfum, 100 ml, each matured for nearly 180 days.</p>
      </div>

      <p className={styles.hint} aria-live="polite">
        <span className={styles.hintDot} />
        <span className={styles.hintDesktop}>
          {hint ? `${hint.product.name} · Select to come closer` : "Select a fragrance"}
        </span>
        <span className={styles.hintMobile}>Touch a niche to come closer</span>
      </p>

      {sheet && (
        <Sheet
          item={sheet}
          index={sheetIndex}
          total={total}
          shown={sheetShown}
          added={added}
          tiers={fusionOn ? tiersLit : null}
          onAdd={handleAdd}
          onBack={back}
          onStep={step}
        />
      )}
    </section>
  );
}

function Sheet({ item, index, total, shown, added, tiers, onAdd, onBack, onStep }) {
  const { product } = item;
  const size = product.sizes?.[product.sizes.length - 1];
  const isSet = product.family === "set";
  const notes = [
    ["Top", product.notes?.top],
    ["Heart", product.notes?.heart],
    ["Base", product.notes?.base],
  ].filter(([, list]) => list?.length);

  return (
    <article className={`${styles.sheet} ${shown ? styles.sheetShow : ""}`} aria-label={product.name}>
      <p className={styles.eyebrow}>
        N°{pad(index + 1)} · {isSet ? "Discovery set" : "Eau de parfum"}
      </p>
      <h2 className={styles.sheetTitle}>
        <SplitName name={product.name} />
      </h2>
      <p className={styles.line}>{product.shortDescription}</p>
      {notes.length > 0 && (
        <dl className={`${styles.notes} ${tiers !== null ? styles.fuseNotes : ""}`}>
          {notes.map(([label, list], j) => (
            <div key={label} className={tiers !== null && j <= tiers ? styles.litRow : undefined}>
              <dt>{label}</dt>
              <dd>{list.join(", ")}</dd>
            </div>
          ))}
        </dl>
      )}
      {size && (
        <p className={styles.price}>
          <span className={styles.priceValue}>{formatINR(size.price)}</span>
          <span className={styles.priceMeta}>{isSet ? "3 × 10 ml" : `Eau de parfum · ${size.label}`}</span>
        </p>
      )}
      <div className={styles.actions}>
        <button type="button" className={`${styles.add} ${added ? styles.addDone : ""}`} onClick={onAdd} disabled={product.comingSoon}>
          {product.comingSoon ? "Coming soon" : added ? "Added ✓" : "Add to bag →"}
        </button>
        <Link href={`/fragrances/${product.slug}`} className={styles.more}>
          View the fragrance →
        </Link>
      </div>
      <div className={styles.sheetFoot}>
        <button type="button" className={styles.back} onClick={onBack}>
          ← Back to the wall
        </button>
        <div className={styles.pager}>
          <button type="button" className={styles.pageBtn} onClick={() => onStep(-1)} aria-label="Previous fragrance">
            ‹
          </button>
          <span className={styles.pos}>
            {pad(index + 1)} / {pad(total)}
          </span>
          <button type="button" className={styles.pageBtn} onClick={() => onStep(1)} aria-label="Next fragrance">
            ›
          </button>
        </div>
      </div>
    </article>
  );
}
