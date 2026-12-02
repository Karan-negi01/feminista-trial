import Link from "next/link";
import styles from "./Hero.module.css";

// Full-screen looping brand film: muted and inline so it autoplays everywhere, with no controls.
// The one line on it leads into the collection.
export default function Hero() {
  return (
    <section className={styles.hero}>
      <video
        className={styles.media}
        src="/videos/home-hero.mp4"
        poster="/images/home-hero-poster.jpg"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        aria-label="Feminista brand film"
      />
      <div className={styles.scrim} />
      <div className={styles.enterWrap}>
        <span className={styles.enterEyebrow}>Maison de Parfum</span>
        <Link href="/fragrances" className={styles.enter}>
          Enter the world of Feminista
        </Link>
      </div>
    </section>
  );
}
