"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { z } from "zod";

import { contactSchema, contactSubject, contactTopics } from "@/lib/contact";

export function Contact({ recipient }: { recipient?: string }) {
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const input = contactSchema.safeParse(Object.fromEntries(new FormData(form)));
    setNotice("");
    setError("");
    if (!input.success) {
      setError("Enter a valid email address and a message.");
      return;
    }
    if (recipient) {
      const body = (input.data.name ? input.data.name + "\n\n" : "") + input.data.message + "\n\nReply to: " + input.data.email;
      setNotice("Finish sending your message in your email app.");
      window.location.href = `mailto:${recipient}?subject=${encodeURIComponent(contactSubject(input.data))}&body=${encodeURIComponent(body)}`;
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input.data),
      });
      const result = z.strictObject({ ok: z.boolean(), message: z.string().min(1) }).parse(await response.json());
      if (response.ok && result.ok) {
        form.reset();
        setNotice(result.message);
      } else {
        setError(result.message);
      }
    } catch {
      setError("Couldn’t confirm delivery. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-heading" className="support-panel">
      <h2 id="contact-heading" className="section-title">Get in touch</h2>
      <form
        onSubmit={submit}
        onChange={() => { setNotice(""); setError(""); }}
        method="post"
        className="contact-form"
      >
        <fieldset disabled={busy} className="grid min-w-0 gap-4 sm:gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="min-w-0">
              Name <span className="text-navy/65">· optional</span>
              <input name="name" placeholder="Your name" autoComplete="name" maxLength={80} />
            </label>
            <label className="min-w-0">
              Email
              <input type="email" name="email" placeholder="you@example.com" autoComplete="email" maxLength={254} required />
            </label>
          </div>
          <label>
            Message
            <textarea name="message" rows={4} placeholder="How can we help?" maxLength={1200} required />
          </label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative">
              <span className="sr-only">Topic (optional)</span>
              <select name="topic" defaultValue="">
                <option value="">Topic · optional</option>
                {contactTopics.map((topic) => <option key={topic}>{topic}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={16} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
            </label>
            <button className="access-cta" type="submit">
              {recipient ? "Open email app" : busy ? "Sending…" : "Send message"} <ArrowUpRight aria-hidden="true" size={18} />
            </button>
          </div>
        </fieldset>
        <p role="status" className="mt-4 text-sm empty:hidden">{notice}</p>
        {error && <p role="alert" className="mt-4 text-sm text-rose-900">{error}</p>}
      </form>
    </section>
  );
}
