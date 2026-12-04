import Link from "next/link";
import Image from "next/image";
import styles from "./page.module.css";
import AnimateIn from "@/components/ui/AnimateIn";

export const metadata = {
  title: "Our Story — Feminista",
  description: "Feminista is built on a simple belief: femininity has never belonged to a single definition. The story of the House of Feminista.",
  alternates: { canonical: "/our-story" },
  openGraph: {
    title: "Our Story — Feminista",
    description: "Modern femininity, composed. The philosophy and Maison behind Feminista.",
    url: "/our-story",
    type: "website",
  },
};

const FIGURES = [
  {
    src: "/images/story/fresca-lab-dropper.png",
    alt: "Fresca being measured with a dropper",
    caption:
      "Every Feminista composition begins with patience. Rare absolutes and naturals are sourced with care, then left to mature in quiet stillness for nearly 180 days — long enough for each note to soften into the next, until the fragrance no longer smells of ingredients, but of a woman.",
  },
  {
    src: "/images/story/vers-notes-sketch.webp",
    alt: "Vers beside a hand-drawn sketch of its notes",
    caption:
      "This patience is not a marketing point — it is the House's only method. We believe a fragrance rushed to market is a fragrance left unfinished, and Feminista would rather arrive late than incomplete.",
  },
  {
    src: "/images/story/locken-ingredients-flatlay.webp",
    alt: "Locken among its ingredients",
    caption:
      "From rare botanicals to the rarest naturals, every ingredient earns its place. Nothing is added for volume — only for the depth, character and signature it leaves behind.",
  },
];

const PILLARS = [
  {
    num: "I",
    title: "Femininity",
    body: "Femininity has no single definition. It can be soft and commanding, graceful and fearless, intimate and entirely individual.",
  },
  {
    num: "II",
    title: "Presence",
    body: "Each composition is thoughtfully balanced to complement her presence — not define it. Fragrance should not introduce her. It should leave her remembered.",
  },
  {
    num: "III",
    title: "Craftsmanship",
    body: "Crafted with carefully selected ingredients and matured with patience, every fragrance unfolds slowly, revealing depth and character.",
  },
];

export default function OurStoryPage() {
  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <Image
          src="/images/products/locken-stairs-woman.webp"
          alt="A woman in black on a staircase, holding a Feminista bottle behind her back"
          fill
          preload
          className={styles.heroImg}
          sizes="100vw"
        />
        <div className={styles.wrap}>
          <AnimateIn className={styles.heroCopy}>
            <p className={styles.eyebrow}>Our story</p>
            <h1 className={styles.display}>
              The House of <em>Feminista</em>
            </h1>
          </AnimateIn>
        </div>
      </section>

      <section className={styles.sec}>
        <div className={`${styles.wrap} ${styles.two}`}>
          <AnimateIn as="h2" className={styles.h2}>
            Femininity has never belonged to a <em>single definition.</em>
          </AnimateIn>
          <AnimateIn delay={0.1}>
            <p className={styles.lede}>
              Feminista is built on a simple belief: femininity has never belonged to a single definition. It is
              layered, ever-changing, and beautifully individual. There is beauty in her contrasts, mystery in her
              choices, and something unexpected in every side of her.
            </p>
            <p className={styles.lede}>
              Our fragrances explore these many expressions through notes that unfold, contrasts that surprise, and
              impressions that stay. Each fragrance reveals its own character, one layer at a time. Because there is
              always more to her than the first impression.
            </p>
          </AnimateIn>
        </div>
      </section>

      <section className={`${styles.sec} ${styles.secFlush}`}>
        <div className={`${styles.wrap} ${styles.trio}`}>
          {FIGURES.map((f, i) => (
            <AnimateIn as="figure" key={f.src} delay={i * 0.1} className={styles.figure}>
              <div className={styles.figImg}>
                <Image src={f.src} alt={f.alt} fill className={styles.cover} sizes="(max-width: 900px) 100vw, 33vw" />
              </div>
              <figcaption className={styles.caption}>{f.caption}</figcaption>
            </AnimateIn>
          ))}
        </div>
      </section>

      <section className={styles.band}>
        <Image
          src="/images/art-of-180-locken-loom.webp"
          alt="Locken on folded linen beside a hand spindle"
          fill
          className={styles.bandImg}
          sizes="100vw"
        />
        <div className={styles.wrap}>
          <AnimateIn className={styles.bandCopy}>
            <p className={`${styles.eyebrow} ${styles.bandEyebrow}`}>180 days in the making.</p>
            <h2 className={`${styles.h1} ${styles.bandTitle}`}>
              Made to be
              <br />
              <em>remembered</em>
            </h2>
            <Link href="/the-art-of-180" className={styles.link}>
              Explore the Art of 180 <i aria-hidden="true">→</i>
            </Link>
          </AnimateIn>
        </div>
      </section>

      <section className={styles.sec}>
        <div className={styles.wrap}>
          <AnimateIn className={styles.center}>
            <p className={styles.eyebrow}>Our philosophy</p>
            <h2 className={`${styles.h2} ${styles.pillarsTitle}`}>What Feminista stands for</h2>
          </AnimateIn>
          <div className={styles.pillars}>
            {PILLARS.map((p, i) => (
              <AnimateIn key={p.num} delay={i * 0.1} className={styles.pillar}>
                <b className={styles.pillarNum}>{p.num}</b>
                <h3 className={styles.h3}>{p.title}</h3>
                <p>{p.body}</p>
              </AnimateIn>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.sec} ${styles.closing}`}>
        <AnimateIn className={`${styles.wrap} ${styles.center}`}>
          <p className={styles.eyebrow}>The collection</p>
          <h2 className={`${styles.h1} ${styles.closingTitle}`}>
            She is never just one thing. <em>Neither is Feminista.</em>
          </h2>
          <Link href="/fragrances" className={styles.btn}>
            Find your essence
          </Link>
        </AnimateIn>
      </section>
    </main>
  );
}
