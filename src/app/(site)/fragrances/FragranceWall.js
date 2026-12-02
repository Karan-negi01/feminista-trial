"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { useToast } from "@/context/ToastContext";
import { formatINR } from "@/lib/format";
import { DETAIL, NICHE_PRODUCTS, WALL } from "./wallConfig";
import styles from "./wall.module.css";

const pad = (n) => String(n).padStart(2, "0");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// One continuous camera move into a niche and back.
const DUR = 1500;
const EASE = "cubic-bezier(.62,0,.22,1)";

const isMobile = () => window.innerHeight > window.innerWidth * 1.05 || window.innerWidth <= 760;

// Where the wall sits on screen: cover, keeping every niche on a phone and trimming the water on wide screens.
function fitWall() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const mobile = isMobile();
  let s = Math.max(vw / WALL.iw, vh / WALL.ih);
  let fade = 0;
  if (mobile && WALL.iw * s > vw * 1.1) s = (vw * 1.1) / WALL.iw;
  const w = WALL.iw * s;
  const h = WALL.ih * s;
  const x = (vw - w) / 2;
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

const placeStyle = (r) => ({ left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });

// The camera move: the wall grows until its crop fills the close-up's box, and the close-up starts as
// exactly that crop on the wall, so both are the same picture all the way.
function moves(i) {
  const W = fitWall();
  const D = fitDetail();
  const c = DETAIL.items[i].crop;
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
  const detailLayerRef = useRef(null);
  const detailPlateRef = useRef(null);
  const detailImgRef = useRef(null);
  const shadeRef = useRef(null);
  const state = useRef({ lit: -1, current: -1, busy: false });
  const decoded = useRef(new Map());

  const [layout, setLayout] = useState(null);
  const [ready, setReady] = useState(false);
  const [lit, setLit] = useState(-1);
  const [current, setCurrent] = useState(-1);
  const [sheetIndex, setSheetIndex] = useState(-1);
  const [sheetShown, setSheetShown] = useState(false);
  const [added, setAdded] = useState(false);

  const total = items.length;
  const accent = items[lit >= 0 ? lit : current >= 0 ? current : 0]?.accent;

  // ---------- layout ----------
  const doLayout = useCallback(() => {
    const W = fitWall();
    const D = fitDetail();
    setLayout({ W, D });
    const plate = wallPlateRef.current;
    if (plate && state.current.lit >= 0) aim(state.current.lit);
  }, []);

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
    const r = WALL.niche[i];
    const reach = WALL.reach[i];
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
    [wallPlateRef, detailPlateRef, detailLayerRef, shadeRef].forEach((r) => r.current?.getAnimations().forEach((a) => a.cancel()));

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
    [light, preload]
  );

  const back = useCallback(async () => {
    const st = state.current;
    if (st.busy || st.current < 0) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    st.busy = true;
    const i = st.current;
    setSheetShown(false);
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
      st.busy = true;
      const i = (st.current + d + total) % total;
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
    [preload, total]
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
  const hint = lit >= 0 ? items[lit] : null;
  const sheet = sheetIndex >= 0 ? items[sheetIndex] : null;

  const rootClass = [styles.world, ready ? styles.ready : "", lit >= 0 ? styles.lit : "", current >= 0 ? styles.inDetail : ""].join(" ");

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
            src={WALL.src}
            alt="Locken, Vers, Fresca and the Discovery Set, each lit in its own niche in a dark stone wall above still water"
            decoding="async"
            fetchPriority="high"
            draggable={false}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.glow} src={WALL.src} alt="" aria-hidden="true" decoding="async" draggable={false} />
          <div className={styles.dim} aria-hidden="true" />
          <div className={styles.zones} role="group" aria-label="Choose a fragrance">
            {items.map((n, i) => {
              if (!n.product) return null;
              const r = WALL.niche[i];
              const size = n.product.sizes?.[n.product.sizes.length - 1];
              return (
                <button
                  key={n.slug}
                  type="button"
                  className={`${styles.zone} ${lit === i ? styles.zoneOn : ""}`}
                  style={{ left: `${r[0] * 100}%`, top: `${r[1] * 100}%`, width: `${r[2] * 100}%`, height: `${r[3] * 100}%` }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === "mouse") light(i);
                  }}
                  onFocus={() => light(i)}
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

      <div ref={shadeRef} className={styles.shade} aria-hidden="true" />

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
          onAdd={handleAdd}
          onBack={back}
          onStep={step}
        />
      )}
    </section>
  );
}

function Sheet({ item, index, total, shown, added, onAdd, onBack, onStep }) {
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
        <dl className={styles.notes}>
          {notes.map(([label, list]) => (
            <div key={label}>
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
