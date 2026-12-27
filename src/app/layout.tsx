import type { Metadata } from "next";
import { Archivo_Black, Caveat, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-display",
});

const caveat = Caveat({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-hand",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Twiggy — Dinner Got Company.",
  description:
    "120+ kitchens, 3,000+ dishes across 6 Indian cities. Order by chat, Hinglish, or voice.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${archivoBlack.variable} ${caveat.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans bg-[#FFFAF0] text-[#11110F] antialiased selection:bg-[#FFC521] selection:text-[#11110F] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
