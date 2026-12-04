"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./page.module.css";
import ScentBottle from "@/components/ui/ScentBottle";
import AnimateIn from "@/components/ui/AnimateIn";
import QuantitySelector from "@/components/ui/QuantitySelector";
import { formatINR } from "@/lib/format";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";
import { useRouter } from "next/navigation";
import { NICHE_PRODUCTS } from "../wallConfig";

// One picture per tier of notes; products without a set here show the description alone.
const NOTE_IMAGES = {
  locken: { top: "/images/notes/locken-top.webp", heart: "/images/notes/locken-heart.webp", base: "/images/notes/locken-base.webp" },
  vers: { top: "/images/notes/vers-top.webp", heart: "/images/notes/vers-heart.webp", base: "/images/notes/vers-base.webp" },
  fresca: { top: "/images/notes/fresca-top.webp", heart: "/images/notes/fresca-heart.webp", base: "/images/notes/fresca-base.webp" },
};

// Headings and taglines end without a full stop (the copy keeps its stops; only the display drops the last one).
const noStop = (t) => (t ? t.replace(/\.\s*$/, "") : t);

// Phones only: a full-width portrait between the purchase panel and the longer story below it, so the two
// sets of folds do not run into one another. Each is the gallery's photograph of the bottle in a hand.
const STORE = "https://euiwydvmsejvaxodlaam.supabase.co/storage/v1/object/public/product-images";
const INTERLUDE = {
  locken: `${STORE}/chatgpt-image-sep-28-2026-07-45-55-am-1790662274028.png`,
  vers: `${STORE}/chatgpt-image-sep-28-2026-07-48-58-am-1790661607245.png`,
  fresca: `${STORE}/chatgpt-image-sep-28-2026-07-52-06-am-1790662588243.png`,
};

// When each fragrance is at its best: the season, the hour and the moment it was composed for.
const WHEN_TO_WEAR = {
  locken: [
    ["Season", "Autumn and winter, when its warmth has room to unfold"],
    ["Time", "Evening"],
    ["Moment", "Dinners, celebrations, and any room she means to be remembered in"],
  ],
  vers: [
    ["Season", "All year"],
    ["Time", "Day into night"],
    ["Moment", "Everyday rituals and close, quiet company; it stays near the skin"],
  ],
  fresca: [
    ["Season", "Spring and summer"],
    ["Time", "Daytime"],
    ["Moment", "Brunches, travel and spontaneous plans; effortless from the first spray"],
  ],
  "discovery-set": [
    ["How", "One fragrance a day, so each can develop fully on your skin"],
    ["Ideal for", "Travel, gifting, and finding your signature before the full bottle"],
  ],
};

const FAQS = [
  { q: "How long does delivery take?", a: "Every order is delivered within 7 days, anywhere in India, and shipping is complimentary." },
  {
    q: "Can I return or exchange a fragrance?",
    a: "As fragrances cannot be resold once dispatched, all sales are final. If your order arrives damaged, write to us within 48 hours of delivery for a replacement.",
  },
  {
    q: "What is the Art of 180?",
    a: "Every Feminista composition is left to mature for nearly 180 days before it is bottled, so its notes soften and settle into each other.",
  },
  { q: "How should I store my perfume?", a: "Keep the bottle closed, in a cool, dry place away from direct sunlight and heat." },
  {
    q: "Not sure which one is yours?",
    a: "Try all three first with the Discovery Set: Locken, Vers and Fresca in 10 ml travel sprays.",
  },
];

export default function PDPClient({ product }) {
  // Each fragrance is sold as one variant (the last entry); no size choice is shown.
  const sizeIdx = product.sizes.length - 1;
  const [qty, setQty] = useState(1);
  const gallery = product.images?.length ? product.images : ["/images/products/locken-real.jpg"];
  const [heroImage, ...restImages] = gallery;
  const { addToCart } = useCart();
  const { toggleWishlist, isWishlisted } = useWishlist();
  const { showToast } = useToast();
  const router = useRouter();
  const wished = isWishlisted(product.id);
  const size = product.sizes[sizeIdx];
  // Back to the fragrance wall, opened on this product's own niche when it has one.
  const niche = NICHE_PRODUCTS.findIndex((n) => n.slug === product.slug);
  // Collapsible details beside the purchase controls; a section without content is left out.
  const noteRows = [
    ["Top", product.notes?.top],
    ["Heart", product.notes?.heart],
    ["Base", product.notes?.base],
  ].filter(([, list]) => list?.length);
  const SET = product.slug === "discovery-set";
  const details = [
    {
      title: "The Fragrance",
      body: (
        <>
          {product.shortDescription && <p>{product.shortDescription}</p>}
          <dl className={styles.foldNotes}>
            {product.moodLabel && product.moodDescription && (
              <div>
                <dt>Mood</dt>
                <dd>
                  {product.moodLabel}. {product.moodDescription}
                </dd>
              </div>
            )}
            <div>
              <dt>Type</dt>
              <dd>{SET ? "Eau de Parfum, three 10 ml travel sprays" : `Eau de Parfum, ${size?.label || "100 ml"}`}</dd>
            </div>
            <div>
              <dt>Matured</dt>
              <dd>Nearly 180 days before bottling</dd>
            </div>
            {SET && (
              <div>
                <dt>Inside</dt>
                <dd>Locken, Vers and Fresca</dd>
              </div>
            )}
          </dl>
        </>
      ),
    },
    {
      title: "Fragrance Notes",
      body: noteRows.length > 0 && (
        <>
          <dl className={styles.foldNotes}>
            {noteRows.map(([label, list]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{list.join(", ")}</dd>
              </div>
            ))}
          </dl>
          {!SET && (
            <p className={styles.foldAside}>
              The top notes greet you in the first minutes, the heart opens within the hour, and the base stays
              close to the skin for the rest of the day.
            </p>
          )}
        </>
      ),
    },
    {
      title: "When to Wear",
      body: WHEN_TO_WEAR[product.slug] && (
        <dl className={styles.foldNotes}>
          {WHEN_TO_WEAR[product.slug].map(([label, text]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    // How to apply and the ingredients are told in full below the fold, so this panel keeps to what
    // matters at the moment of buying.
    {
      title: "Care & Storage",
      body: (
        <p>
          Keep the bottle upright, capped, and away from sunlight, heat and humidity; a drawer or a cool shelf
          is better than the bathroom. Kept this way, the fragrance stays true to its first spray for years.
        </p>
      ),
    },
    {
      title: "Shipping & Returns",
      body: (
        <p>
          Complimentary shipping across India, delivered within 7 days. As fragrances cannot be resold once
          dispatched, all sales are final; if your order arrives damaged, write to us within 48 hours for a
          replacement.
        </p>
      ),
    },
  ].filter((item) => item.body);
  // Below the fold, in the manner of a house product page: the full description with a picture for each
  // tier of notes, then how to apply, questions and ingredients.
  const tierImages = NOTE_IMAGES[product.slug];
  const tiers = [
    { label: "Top Notes", key: "top" },
    { label: "Heart Notes", key: "heart" },
    { label: "Base Notes", key: "base" },
  ].filter((t) => product.notes?.[t.key]?.length);
  const below = [
    {
      title: "Product Description",
      body: (
        <>
          {product.overview?.length > 0 ? (
            product.overview.map((block) => (
              <p key={block.title} className={styles.describeText}>
                <strong>{block.title}.</strong> {block.body}
              </p>
            ))
          ) : (
            <p className={styles.describeText}>{product.shortDescription}</p>
          )}
          {tierImages && tiers.length > 0 && (
            <div className={styles.noteCards}>
              {tiers.map((t) => (
                <figure key={t.key} className={styles.noteCard}>
                  <div className={styles.noteMedia}>
                    <Image
                      src={tierImages[t.key]}
                      alt={`${product.name} ${t.label.toLowerCase()}: ${product.notes[t.key].join(", ")}`}
                      fill
                      sizes="(max-width: 900px) 100vw, 33vw"
                      className={styles.noteImg}
                    />
                  </div>
                  <figcaption>
                    <span className={styles.noteLabel}>{t.label}</span>
                    <span className={styles.noteList}>{product.notes[t.key].join(", ")}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </>
      ),
    },
    { title: "How to Apply", body: product.howToWear && <p className={styles.describeText}>{product.howToWear}</p> },
    {
      title: "FAQs",
      body: (
        <dl className={styles.faqs}>
          {FAQS.map((f) => (
            <div key={f.q}>
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    { title: "Ingredients", body: product.ingredients && <p className={styles.describeSmall}>{product.ingredients}</p> },
  ].filter((item) => item.body);
  const wallHref = niche >= 0 ? `/fragrances#${String(niche + 1).padStart(2, "0")}` : "/fragrances";

  function handleAddToCart() {
    addToCart(product, size, qty);
    showToast(`${product.name} added to your bag`);
  }

  function handleQuickCheckout() {
    addToCart(product, size, qty, { silent: true });
    router.push("/checkout");
  }

  if (product.comingSoon) {
    return (
      <main>
        <AnimateIn className={styles.comingSoonWrap}>
          <div className={styles.comingSoonImage}>
            <Image src={heroImage} alt={product.name} fill className={styles.productPhoto} priority />
          </div>
          <div className={styles.comingSoonInfo}>
            <div className={styles.expression}>{product.expression}</div>
            <h1 className={styles.name}>{product.name}</h1>
            <p className={styles.tagline}>{noStop(product.tagline)}</p>
            <Link href="/fragrances" className="btn btn-gold" style={{ marginTop: 8 }}>
              Explore Available Fragrances
            </Link>
          </div>
        </AnimateIn>
      </main>
    );
  }

  return (
    <main>
      <nav className={styles.wallBack} aria-label="Breadcrumb">
        <Link href={wallHref}>← Back to the wall</Link>
      </nav>
      <div className={styles.top}>
        {/* Desktop: a tall hero that stays pinned, beside a column of the remaining shots that scrolls
            past it. Mobile: every image in one swipeable row. */}
        <div className={styles.gallery}>
          <div
            className={styles.mainImage}
            style={{ background: `linear-gradient(160deg, ${product.accentSoft}66, var(--bg-alt))` }}
          >
            {product.family === "set" && !product.images?.length ? (
              <ScentBottle isSet size={280} />
            ) : (
              <Image
                src={heroImage}
                alt={product.name}
                fill
                className={styles.productPhoto}
                sizes="(max-width: 900px) 88vw, 34vw"
                priority
              />
            )}
          </div>
          {restImages.length > 0 && (
            <div className={styles.imageStack}>
              {restImages.map((src, i) => (
                <div
                  key={src}
                  className={styles.stackImage}
                  style={{ background: `linear-gradient(160deg, ${product.accentSoft}66, var(--bg-alt))` }}
                >
                  <Image
                    src={src}
                    alt={`${product.name} ${i + 2}`}
                    fill
                    className={styles.productPhoto}
                    sizes="(max-width: 900px) 88vw, 34vw"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* data-lenis-prevent: the site's smooth scroll would otherwise swallow the wheel inside this panel. */}
        <AnimateIn delay={0.15} className={styles.info} data-lenis-prevent>
          <div className={styles.expression}>{product.expression}</div>
          <h1 className={styles.name}>{product.name}</h1>
          <div className={styles.ratingRow}>
            <span className={styles.stars}>
              {Array.from({ length: 5 }).map((_, i) => (
                <svg key={i} width="13" height="13" viewBox="0 0 24 24" fill={i < Math.round(product.rating) ? "var(--gold)" : "var(--sand-60)"}>
                  <path d="M12 2l2.9 6.6L22 9.2l-5 4.9L18.2 21 12 17.4 5.8 21 7 14.1l-5-4.9 7.1-0.6L12 2z" />
                </svg>
              ))}
            </span>
            <span className={styles.ratingText}>
              {product.rating} · {product.reviews} reviews
            </span>
          </div>
          <p className={styles.tagline}>{noStop(product.tagline)}</p>
          <div className={styles.price}>
            {product.compareAtPrice && (
              <span style={{ textDecoration: "line-through", color: "var(--ink-faint)", fontSize: 16, marginRight: 10 }}>
                {formatINR(product.compareAtPrice)}
              </span>
            )}
            {formatINR(size.price)}
            {/* Full bottles are 100 ml; the Discovery Set holds three 10 ml travel sprays. */}
            <span className={styles.volume}>{product.family === "set" ? "3 × 10 ml" : size.label}</span>
          </div>
          <p className={styles.priceNote}>Inclusive of all taxes · Complimentary shipping</p>

          <div className={styles.fieldLabel}>Quantity</div>
          <div className={styles.qtyRow}>
            <QuantitySelector value={qty} onChange={setQty} />
            <span className={styles.stockNote}>In stock · Ships within 7 days</span>
          </div>

          <div className={styles.actionRow}>
            <div className={styles.actionTopRow}>
              <button className="btn btn-primary" onClick={handleAddToCart}>
                Add to Cart — {formatINR(size.price * qty)}
              </button>
              <button
                className={`btn btn-ghost ${styles.wishBtnCompact}`}
                onClick={() => {
                  toggleWishlist(product.id);
                  showToast(wished ? `Removed ${product.name} from wishlist` : `Added ${product.name} to wishlist`);
                }}
                aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
                aria-pressed={wished}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill={wished ? "#6d1f3a" : "none"} stroke={wished ? "#6d1f3a" : "currentColor"} strokeWidth="1.5">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
            </div>
            <button className="btn btn-gold btn-block" onClick={handleQuickCheckout}>
              Buy Now
            </button>
          </div>

          <div className={styles.trustRow}>
            <div className={styles.trustItem}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                <rect x="2.5" y="7" width="13" height="10.5" rx="1" />
                <path d="M15.5 10.5h3.2l2.8 3v4H15.5z" />
                <circle cx="7" cy="19" r="1.6" />
                <circle cx="17.5" cy="19" r="1.6" />
              </svg>
              <span>Complimentary shipping</span>
            </div>
            <div className={styles.trustItem}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3.5 2" />
              </svg>
              <span>Delivered within 7 days</span>
            </div>
            <div className={styles.trustItem}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2">
                <path d="M12 2.5l7 3.2v5.4c0 5-3 8.4-7 10.4-4-2-7-5.4-7-10.4V5.7z" />
                <path d="M9 12l2 2 4-4.5" />
              </svg>
              <span>100% authentic, always</span>
            </div>
          </div>

          <div className={styles.accordion}>
            {details.map((item, i) => (
              <details key={item.title} className={styles.fold} open={i === 0}>
                <summary className={styles.foldHead}>
                  <span>{item.title}</span>
                  <span className={styles.foldIcon} aria-hidden="true" />
                </summary>
                <div className={styles.foldBody}>{item.body}</div>
              </details>
            ))}
          </div>

        </AnimateIn>
      </div>

      <figure className={styles.interlude}>
        <Image
          src={INTERLUDE[product.slug] || product.cardImage || product.images?.[0]}
          alt={`${product.name} held in the hand`}
          fill
          sizes="100vw"
          className={styles.interludeImg}
        />
        <figcaption className={styles.interludeCopy}>
          {product.expression && <span className={styles.interludeEyebrow}>{product.expression}</span>}
          <span className={styles.interludeLine}>{noStop(product.moodDescription || product.tagline)}</span>
        </figcaption>
      </figure>

      <section className={styles.describe} aria-label={`More about ${product.name}`}>
        <p className={styles.describeEyebrow}>More about {product.name}</p>
        {below.map((item, i) => (
          <details key={item.title} className={styles.describeFold} open={i === 0}>
            <summary className={styles.describeHead}>
              <span>{item.title}</span>
              <span className={styles.foldIcon} aria-hidden="true" />
            </summary>
            <div className={styles.describeBody}>{item.body}</div>
          </details>
        ))}
      </section>

    </main>
  );
}
