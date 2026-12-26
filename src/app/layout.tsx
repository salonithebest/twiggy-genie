import type { Metadata } from "next";
import { Anton, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const anton = Anton({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-display",
});

const inter = Inter({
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
  title: "TWIGGY — NOW SHOWING",
  description:
    "120+ kitchens. 3,000+ dishes. 6 Indian cities. Chat, Hinglish, and voice ordering.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${inter.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-[#0A0A0A] text-[#FFF4E0] antialiased selection:bg-[#FFD60A] selection:text-[#0A0A0A] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
