import { connection } from "next/server";
import { site } from "@/lib/site";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: site,
  icons: {
    icon: { url: "/icon.webp", type: "image/webp", sizes: "580x580" },
  },
  robots: { index: Boolean(site), follow: Boolean(site) },
  openGraph: {
    type: "website",
    siteName: "Yapbit",
    images: site ? [{ url: "/icon.webp", alt: "Yapbit", width: 580, height: 580 }] : [],
  },
  twitter: { card: "summary" },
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
