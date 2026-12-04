import type { Metadata } from "next";
import { Suspense } from "react";
import type { ReactNode } from "react";
import { Inter, Lexend, Literata, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { CookieConsent } from "@/components/legal/cookie-consent";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Midnight Library",
  description: "A calm place to read and publish serialized fiction.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} ${literata.variable} ${lexend.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="aurora-background" aria-hidden="true" />
        <Suspense fallback={null}>
          <CookieConsent />
        </Suspense>
        {children}
        <Toaster position="top-center" offset={80} theme="dark" />
      </body>
    </html>
  );
}
