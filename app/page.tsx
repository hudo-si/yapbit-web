import { site } from "@/lib/site";
import { mograph } from "./fonts";
import { z } from "zod";
import { ArrowDown, ArrowUp, ArrowUpRight, CornerDownRight, ListChecks, Mic, PenLine } from "lucide-react";
import { VoicePlayground } from "@/components/playground/voice-preview";
import { EarlyAccess } from "@/components/sections/early-access";
import { Navigation } from "@/components/sections/navigation";
import { Questions } from "@/components/sections/questions";
import { Contact } from "@/components/sections/contact";

export const metadata = { alternates: { canonical: site } };

function Hero() {
  return (
    <div className={`hero ${mograph.variable}`} id="top">
      <Navigation />
      <div aria-hidden="true" className="thermal thermal-top">YAPBIT</div>
      <div aria-hidden="true" className="thermal thermal-bottom">YAPBIT</div>
      <section className={`hero-copy ${mograph.className}`}>
        <h1>say what you mean<br />get things done faster.</h1>
        <p className="hero-description">
          Yapbit turns your voice into polished messages, emails, and tasks you can act on.
        </p>
        <div className="flex flex-wrap justify-center gap-2.5 sm:gap-3">
          <a href="#playground" className="button hero-button white-button">
            <Mic aria-hidden="true" size="1.125em" />Try Yapbit
          </a>
          <a href="#early-access" className="button hero-button border border-white/30 bg-white/5 hover:bg-white/15">
            Join early access <ArrowUpRight aria-hidden="true" size="1.125em" />
          </a>
        </div>
      </section>
      <a href="#about" className="hero-down" aria-label="Scroll to About">
        <ArrowDown size={20} aria-hidden="true" />
      </a>
    </div>
  );
}

function About() {
  return (
    <section id="about" aria-labelledby="about-heading" className={`about-zone ${mograph.className}`}>
      <header className="site-width text-center">
        <p className="mb-3 text-[15px] tracking-tight sm:mb-4 text-ice/80 sm:text-lg">About Yapbit</p>
        <h2 id="about-heading" className="section-title">Two ways to use your voice.</h2>
      </header>
      <div className="site-width mt-7 grid gap-4 sm:mt-10 sm:gap-5 md:mt-14 md:grid-cols-2">
        <article className="feature">
          <h3><PenLine aria-hidden="true" strokeWidth={1.5} />Write</h3>
          <p className="feature-speech">“Hey Maya, let’s meet at 6:30… actually, make that 7:30.”</p>
          <p className="feature-result">
            <CornerDownRight aria-hidden="true" strokeWidth={1.5} />
            <span className="text-balance">Hey Maya, let’s meet at 7:30.</span>
          </p>
        </article>
        <article className="feature">
          <h3><ListChecks aria-hidden="true" strokeWidth={1.5} />Actions</h3>
          <p className="feature-speech">“Remind me to call Sam tomorrow at 3 pm.”</p>
          <p className="feature-result">
            <CornerDownRight aria-hidden="true" strokeWidth={1.5} />
            <span>Call Sam <span className="inline-block text-ice/80">· Tomorrow, 3 pm</span></span>
          </p>
        </article>
      </div>
    </section>
  );
}

function Footer() {
  const email = "contact@yapbit.in";

  return (
    <footer id="footer" className={`site-footer ${mograph.className}`}>
      <div className="site-width footer-intro">
        <div>
          <h2 className="section-title">Just Yap It.</h2>
          <p className="mt-3 max-w-[25em] text-balance text-[17px] leading-snug text-navy/80 sm:text-xl">
            Speak naturally. Yapbit turns your thoughts into clear messages, emails, and tasks.
          </p>
        </div>
        <div className="grid shrink-0 justify-items-center gap-2">
          <a href="#early-access" className="access-cta">
            Join early access <ArrowUpRight aria-hidden="true" size={18} />
          </a>
          <a href={`mailto:${email}`} className="footer-link">{email}</a>
        </div>
      </div>
      <div className="footer-horizon">
        <div className="footer-aura" aria-hidden="true" />
        <p className="footer-brand" aria-hidden="true">Yapbit</p>
        <div className="site-width footer-base">
          <p>© {new Date().getFullYear()} Yapbit</p>
          <nav aria-label="Footer" className="flex gap-5 sm:gap-7">
            <a className="footer-link" href="#contact">Contact</a>
            <a className="footer-link" href="/privacy">Privacy</a>
            <a className="footer-link" href="/terms">Terms</a>
          </nav>
          <a className="footer-link gap-2" href="#top">
            Back to top <ArrowUp aria-hidden="true" size={16} />
          </a>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  const fallbackEmail = process.env.SMTP_HOST?.trim()
    ? undefined
    : z.email().safeParse(process.env.CONTACT_EMAIL?.trim()).data;
  return (
    <>
      <a className="sr-only z-20 rounded-full bg-white p-4 focus:fixed focus:top-3 focus:left-3 focus:not-sr-only" href="#playground">
        Skip to playground
      </a>
      <Hero />
      <main className="home-content">
        <About />
        <div className={`playground-zone ${mograph.className}`}>
          <div className="site-width">
            <VoicePlayground />
          </div>
        </div>
        <div className={`access-zone ${mograph.className}`}>
          <div className="site-width">
            <EarlyAccess />
          </div>
        </div>
        <div className={`support-zone ${mograph.className}`}>
          <div className="site-width grid items-start gap-9 sm:gap-6 lg:grid-cols-2">
            <Questions />
            <Contact recipient={fallbackEmail} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
