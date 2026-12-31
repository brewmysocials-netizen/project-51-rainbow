import type { Metadata } from "next";
import localFont from "next/font/local";
import Navbar from "./components/common/Navbar";
import BackToTop from "./components/common/BackToTop";
import SiteFooter from "./components/common/SiteFooter";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const recoleta = localFont({
  src: "../../public/fonts/recoleta/recoleta-regular.woff2",
  variable: "--font-recoleta",
  display: "swap",
});

/* MIGRATED from 51-rainbow-latest-bhumi: 7-weight Recoleta font instance for migrated pages */
const recoletaFull = localFont({
  src: [
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Thin.woff2",
      weight: "100",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Light.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Medium.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Bold.woff2",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/fonts/recoleta/Recoleta-Font/WOFF2/Recoleta Black.woff2",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-recoleta-full",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Resolved against each page, so every page names its own address as the main one.
  alternates: { canonical: "./" },
  title: "51 Rainbow Ice Cream | Surat, since 1980",
  description:
    "Faloodas, thickshakes, smoothies and ice cream from Surat since 1980. See the menu and find your nearest 51 Rainbow parlour.",
  icons: {
    icon: { url: "/icon.webp", type: "image/webp", sizes: "192x192" },
    apple: { url: "/apple-icon.webp", type: "image/webp", sizes: "180x180" },
  },
  twitter: { card: "summary_large_image" },
  openGraph: {
    siteName: "51 Rainbow Ice Cream",
    locale: "en_IN",
    type: "website",
    // No title here: each page's own title and description are used.
    images: [
      {
        url: "/home/bento/merchandise.webp",
        width: 1672,
        height: 941,
        alt: "51 Rainbow Ice Cream",
      },
    ],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${recoleta.variable} ${recoletaFull.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Navbar />
        {children}
        <SiteFooter />
        <BackToTop />
      </body>
    </html>
  );
}
