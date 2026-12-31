/** One stop on the /legacy map journey. */
export interface LegacyMapStop {
  /** Large label beside the pin: a year, or a country. */
  label: string;
  /** Small label under a country name. */
  subLabel?: string;
  year: string;
  title: string;
  text: string;
  image: string;
  alt: string;
  /** Width divided by height of the picture, used to fit it inside its circle. */
  aspect: number;
  /**
   * Longitude and latitude. The places inside India only give the cart a route to follow.
   * They are not shop addresses and must never be shown as such.
   */
  position: [lon: number, lat: number];
}

export const LEGACY_MAP_ASSETS = "/assets/legacy/map";

export const LEGACY_MAP_STOPS: LegacyMapStop[] = [
  {
    label: "1980",
    year: "1980",
    title: "Baraf Gola",
    text: "It all began with a small cart, a big dream, and a love for ice.",
    image: "baraf-gola.webp",
    alt: "Baraf gola cart",
    aspect: 1.08,
    position: [72.9, 21.2],
  },
  {
    label: "1985",
    year: "1985",
    title: "Sharbat",
    text: "Sharbat became the next chapter, filling every moment with freshness.",
    image: "sharbat.webp",
    alt: "Glass of iced sharbat",
    aspect: 0.8,
    position: [78, 22.2],
  },
  {
    label: "1990",
    year: "1990",
    title: "Ice cream manufacturing begins",
    text: "Our journey into ice cream manufacturing began.",
    image: "manufacturing.webp",
    alt: "Ice cream factory",
    aspect: 1.19,
    position: [83.2, 21.5],
  },
  {
    label: "1995",
    year: "1995",
    title: "Thick shake",
    text: "The Thick Shake joined the journey and won more hearts.",
    image: "thick-shake.webp",
    alt: "Thick shake in a tall glass",
    aspect: 0.48,
    position: [87.5, 22.2],
  },
  {
    label: "2000",
    year: "2000",
    title: "Sharbat brand: Sabras",
    text: "Our very own Sabras brand came to life.",
    image: "sabras.webp",
    alt: "Two bottles of 51 Sabras sharbat",
    aspect: 0.73,
    position: [82.8, 20.8],
  },
  {
    label: "2005",
    year: "2005",
    title: "51 Rainbow ice cream brand",
    text: "The Rainbow Ice Cream brand journey began.",
    image: "ice-cream-brand.webp",
    alt: "51 Rainbow cup piled with scoops",
    aspect: 0.73,
    position: [78, 20.1],
  },
  {
    label: "2010",
    year: "2010",
    title: "Stores in Surat",
    text: "Our stores started spreading across the Surat area.",
    image: "surat-store.webp",
    alt: "51 Rainbow shopfront",
    aspect: 1.14,
    position: [72.9, 21.2],
  },
  {
    label: "2015",
    year: "2015",
    title: "Franchise model",
    text: "The Franchise Model opened a new chapter.",
    image: "franchise.webp",
    alt: "Two hands shaking",
    aspect: 1.65,
    position: [78, 22.3],
  },
  {
    label: "INDIA",
    subLabel: "2016",
    year: "2016",
    title: "Live ice cream",
    text: "Live ice cream brought a whole new experience to life.",
    image: "live-ice-cream.webp",
    alt: "Cup of live ice cream splashing",
    aspect: 0.74,
    position: [83, 21.6],
  },
  {
    label: "USA",
    subLabel: "2017",
    year: "2017",
    title: "Hello, USA",
    text: "Our flavours crossed the ocean and reached the USA.",
    image: "usa.webp",
    alt: "Statue of Liberty",
    aspect: 0.58,
    position: [-74, 40.7],
  },
  {
    label: "KSA",
    subLabel: "2018",
    year: "2018",
    title: "Next stop, KSA",
    text: "Our flavours reached KSA.",
    image: "ksa.webp",
    alt: "Twin towers skyline",
    aspect: 0.76,
    position: [46.7, 24.7],
  },
  {
    label: "UAE",
    subLabel: "2019",
    year: "2019",
    title: "Landing in the UAE",
    text: "Our flavours reached the UAE.",
    image: "uae.webp",
    alt: "Sail-shaped tower in Dubai",
    aspect: 0.46,
    position: [55.3, 25.2],
  },
  {
    label: "INDIA",
    subLabel: "2020",
    year: "2020",
    title: "70+ franchises across India",
    text: "Our family grew to 70+ franchises across India.",
    image: "india-franchises.webp",
    alt: "Map of India",
    aspect: 0.85,
    position: [74.6, 22.4],
  },
  {
    label: "2021",
    year: "2021",
    title: "Fresh ice cream",
    text: "Fresh ice cream joined our growing family.",
    image: "fresh-ice-cream.webp",
    alt: "Swirl of fresh ice cream",
    aspect: 0.68,
    position: [78.9, 21.4],
  },
  {
    label: "2024",
    year: "2024",
    title: "Ice cream cake",
    text: "Ice Cream Cake added more happiness to our journey.",
    image: "ice-cream-cake.webp",
    alt: "Ice cream cake with a cherry",
    aspect: 1.09,
    position: [83.2, 22.4],
  },
  {
    label: "2026",
    year: "2026",
    title: "90+ franchises across India",
    text: "And beyond... More flavours. More smiles. More stories.",
    image: "2026-store.webp",
    alt: "Families walking up to a 51 Rainbow store",
    aspect: 1.9,
    position: [87.6, 22.5],
  },
];
