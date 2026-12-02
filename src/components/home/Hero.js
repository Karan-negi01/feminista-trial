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
        <Link href="/fragrances" className={styles.enter}>
          <span className={styles.enterText}>
            Enter the world of <em>Feminista</em>
          </span>
          <svg width="22" height="12" viewBox="0 0 22 12" fill="none" aria-hidden="true" className={styles.enterArrow}>
            <path d="M0 6H21M21 6L15.5 0.5M21 6L15.5 11.5" stroke="currentColor" strokeWidth="1.2" />
          </svg>
        </Link>
      </div>
    </section>
  );
}
