import { connection } from "next/server";
import { site } from "@/lib/site";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: site,
  robots: { index: Boolean(site), follow: Boolean(site) },
  openGraph: {
    type: "website",
    siteName: "Yapbit",
    images: site ? [{ url: "/voice-wave.webp", alt: "Yapbit", width: 2172, height: 724 }] : [],
  },
  twitter: { card: "summary_large_image" },
  title: { default: "Yapbit — Voice to writing and tasks", template: "%s · Yapbit" },
  description: "Dictate a message, draft an email, or turn a voice note into tasks and reminders. Try Yapbit in your browser.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Each HTML response uses the request-specific CSP nonce set by proxy.ts.
  await connection();
  return (
    <html lang="en" data-scroll-behavior="smooth" className={GeistSans.variable}>
      <body>{children}</body>
    </html>
  );
}
