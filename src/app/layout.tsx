import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  title: "Twiggy — Crave It. Get It Hot.",
  description:
    "Order mouth-watering food safely from 120+ kitchens & 3,000 dishes across 6 Indian cities — by chat, Hinglish, or voice.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${jakarta.variable} ${bricolage.variable} dark`}>
      <body className="font-sans bg-[#0B0D0B] text-[#FFF7E6] antialiased selection:bg-[#FFC900] selection:text-[#0B0D0B] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
