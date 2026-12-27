import type { ReactNode } from "react";
import { mograph } from "../fonts";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function InformationLayout({ children }: { children: ReactNode }) {
  return (
    <main className={`info-page mx-auto max-w-3xl px-5 pt-5 pb-12 sm:px-10 sm:py-16 ${mograph.variable}`}>
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 font-medium hover:underline">
        <ArrowLeft size={18} aria-hidden="true" />Back to Yapbit
      </Link>
      <article className="mt-8 space-y-4 text-pretty leading-relaxed sm:mt-12 sm:leading-7 text-ink/80 [&_h1]:text-ink [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-ink">
        {children}
      </article>
      <Link href="/#contact" className="button mt-10">Contact Yapbit</Link>
    </main>
  );
}
