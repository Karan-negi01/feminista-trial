import { Marcellus, Manrope, Cormorant } from "next/font/google";
import FragranceWall from "./FragranceWall";
import { getProducts } from "@/lib/dataStore";

// The wall's type: a carved-stone serif for names, a clean sans for everything else, an italic for accents.
const marcellus = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-wall-serif" });
const manrope = Manrope({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-wall-sans" });
const cormorant = Cormorant({ subsets: ["latin"], style: "italic", weight: "400", variable: "--font-wall-italic" });

export const metadata = {
  title: "Fragrances — Feminista",
  description: "Explore Locken, Vers, Fresca and the Feminista Discovery Set — three fragrance expressions, one house.",
  alternates: { canonical: "/fragrances" },
  openGraph: {
    title: "Fragrances — Feminista",
    description: "Her, in Three Acts. Explore the full Feminista fragrance collection.",
    url: "/fragrances",
    type: "website",
  },
};

export default async function FragrancesPage() {
  const products = await getProducts();
  return (
    <main className={`${marcellus.variable} ${manrope.variable} ${cormorant.variable}`}>
      <FragranceWall products={products} />
    </main>
  );
}
