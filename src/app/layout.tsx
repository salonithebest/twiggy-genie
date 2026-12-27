import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: "Twiggy — Crave It. Get It Hot.",
  description:
    "120+ kitchens, 3,000+ dishes across 6 Indian cities. Order by chat, Hinglish, or voice.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrainsMono.variable} dark`}>
      <body className="font-sans bg-[#0D0C0B] text-[#FFF7EA] antialiased selection:bg-[#FFD13B] selection:text-[#0D0C0B] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
