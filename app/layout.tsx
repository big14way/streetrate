import type { Metadata } from "next";
import { Mona_Sans, Martian_Mono } from "next/font/google";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const martian = Martian_Mono({ variable: "--font-martian", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Street Rate: what your USDC is really worth in naira",
  description:
    "The naira price you see for a dollar stablecoin against the rate Nigerian exchanges actually pay. Data by Coingecko API.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${mona.variable} ${martian.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
