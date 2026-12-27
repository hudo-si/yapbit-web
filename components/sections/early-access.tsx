"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Copy, KeyRound, Mail, MessageCircle, RefreshCw, Share2 } from "lucide-react";
import { milestones, Rewards } from "./rewards";
import {
  accessRequest, accessResponse, referralCode,
  type AccessRequest, type AccessResponse, type Progress,
} from "@/lib/referrals";

async function requestAccess(input: AccessRequest, signal?: AbortSignal): Promise<AccessResponse> {
  try {
    const response = await fetch("/api/early-access", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = accessResponse.parse(await response.json());
    if (response.ok || data.state === "error") return data;
  } catch {
    // Keep the current form intact on a connection failure.
  }
  return { state: "error", message: "Couldn’t reach early access. Check your connection and try again." };
}

const textButton = "min-h-11 rounded-lg text-sm text-navy/80 hover:underline underline-offset-4 disabled:opacity-50";

function SharePanel({ progress }: { progress: Progress }) {
  const [notice, setNotice] = useState("");
  const linkField = useRef<HTMLInputElement>(null);
  const url = new URL("/", window.location.origin);
  url.searchParams.set("ref", progress.referral_code);
  url.hash = "early-access";
  const link = url.toString();

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Link copied.");
    } catch {
      linkField.current?.select();
      setNotice("Select Copy in your browser to copy the link.");
    }
  }

  async function share() {
    setNotice("");
    try {
      await navigator.share({ title: "Yapbit early access", url: link });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setNotice("Couldn’t open sharing. Copy the link to share it.");
      }
    }
  }

  return (
    <div className="min-w-0">
      <div className="access-field">
        <input
          aria-label="Your invite link" ref={linkField} readOnly value={link}
          onFocus={(event) => event.currentTarget.select()}
        />
        <button type="button" className="access-cta" onClick={copy}>
          <Copy size={17} aria-hidden="true" />Copy link
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5">
        <a className="share-action" href={`https://wa.me/?text=${encodeURIComponent(link)}`} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={17} aria-hidden="true" />WhatsApp
        </a>
        {typeof navigator.share === "function" ? (
          <button type="button" className="share-action" onClick={share}>
            <Share2 size={17} aria-hidden="true" />Share
          </button>
        ) : (
          <a className="share-action" href={`mailto:?subject=Yapbit%20early%20access&body=${encodeURIComponent(link)}`}>
            <Mail size={17} aria-hidden="true" />Share by email
          </a>
        )}
      </div>
      <p role="status" className="text-center text-sm empty:hidden">{notice}</p>
    </div>
  );
}

type Screen = "loading" | "guest" | "code" | "member" | "recover";

export function EarlyAccess() {
  const [screen, setScreen] = useState<Screen>("loading");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [progress, setProgress] = useState<Progress | null>(null);
  const [pending, setPending] = useState<AccessRequest["action"] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const invitation = useRef<string | undefined>(undefined);
  const codeInput = useRef<HTMLInputElement>(null);
  const busy = pending !== null;
  const nextMilestone = progress && milestones.find(({ invites }) => invites > progress.verified_invites);
  const progressTarget = nextMilestone?.invites ?? milestones[milestones.length - 1].invites;

  function display(data: AccessResponse) {
    if (data.state === "error") {
      setError(data.message);
      setScreen((previous) => previous === "loading" || data.verified ? "recover" : previous);
    } else if (data.state === "member") {
      invitation.current = undefined;
      setProgress(data.progress);
      setScreen("member");
      setCode("");
      setEmail("");
    } else if (data.state === "sent") {
      setCode("");
      setScreen("code");
    } else {
      setProgress(null);
      setScreen("guest");
    }
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.getAll("ref").length === 1) invitation.current = referralCode.safeParse(params.get("ref")).data;
    const controller = new AbortController();
    void requestAccess({ action: "status" }, controller.signal).then((data) => {
      if (!controller.signal.aborted) display(data);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (screen === "code") codeInput.current?.focus();
  }, [screen]);

  async function run(input: AccessRequest) {
    if (busy) return;
    setNotice("");
    setError("");
    const parsed = accessRequest.safeParse(input);
    if (!parsed.success) {
      setError(input.action === "verify" ? "Enter the numeric code from your email." : "Enter a valid email address.");
      return;
    }
    setPending(input.action);
    const data = await requestAccess(parsed.data);
    setPending(null);
    display(data);
    if (data.state === "sent" && screen === "code") setNotice("We sent a new code.");
    if (input.action === "status" && data.state === "member") setNotice("Invite count updated.");
  }

  function sendCode() {
    void run({ action: "send", email, ref: invitation.current });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (screen === "code") void run({ action: "verify", email, code });
    else sendCode();
  }

  return (
    <section id="early-access" aria-labelledby="access-heading" className="mx-auto min-w-0 max-w-[62rem] scroll-mt-10">
      <header className="mb-6 text-center sm:mb-7">
        <h2 id="access-heading" className="section-title">
          {screen === "member" ? "You’re on the list." : screen === "code" ? "Check your email" : "Get early access"}
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-[17px] leading-snug text-balance text-navy/85 wrap-anywhere sm:mt-4 sm:text-xl">
          {screen === "member" ? "Share your personal link to invite friends to Yapbit."
            : screen === "code" ? <>Enter the code sent to {email}.</>
            : "Verify your email to join. Invite friends for more time with Pro."}
        </p>
      </header>
      {screen === "loading" && <p role="status" className="grid min-h-16 place-items-center">Checking your signup…</p>}
      {screen === "member" && progress && (
        <div className="invite-panel">
          <div className="min-w-0">
            <p className="text-xl tracking-tight" aria-live="polite">
              {progress.verified_invites} verified {progress.verified_invites === 1 ? "invite" : "invites"}
            </p>
            <progress
              className="invite-progress"
              aria-label="Verified invites toward Pro rewards"
              max={progressTarget}
              value={Math.min(progress.verified_invites, progressTarget)}
            />
            <p className="text-sm text-navy/85">
              {nextMilestone
                ? `${nextMilestone.invites - progress.verified_invites} more for ${nextMilestone.months} months of Pro.`
                : "You’ve reached every milestone."}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-5">
              <button type="button" disabled={busy} className={`${textButton} inline-flex items-center gap-1.5`} onClick={() => void run({ action: "status" })}>
                <RefreshCw aria-hidden="true" size={14} />{pending === "status" ? "Refreshing…" : "Refresh count"}
              </button>
              <button type="button" disabled={busy} className={textButton} onClick={() => void run({ action: "signout" })}>
                {pending === "signout" ? "Signing out…" : "Sign out"}
              </button>
            </div>
          </div>
          <SharePanel progress={progress} />
        </div>
      )}
      {screen === "recover" && (
        <div className="text-center">
          <button type="button" disabled={busy} className="access-cta" onClick={() => void run({ action: "status" })}>
            {busy ? "Checking…" : "Try again"}
          </button>
        </div>
      )}
      {(screen === "guest" || screen === "code") && (
        <form onSubmit={submit} className="mx-auto max-w-[32rem]">
          <fieldset disabled={busy} className="min-w-0">
            <div className="access-field">
              {screen === "guest" ? (
                <>
                  <Mail size={20} aria-hidden="true" />
                  <input
                    aria-label="Email address" type="email" required maxLength={254} autoComplete="email"
                    value={email} placeholder="Email address"
                    onChange={(event) => setEmail(event.currentTarget.value)}
                  />
                </>
              ) : (
                <>
                  <KeyRound size={20} aria-hidden="true" />
                  <input
                    aria-label="Verification code" ref={codeInput} placeholder="Email code"
                    type="text" inputMode="numeric" autoComplete="one-time-code" required maxLength={10}
                    value={code} onChange={(event) => setCode(event.currentTarget.value)}
                  />
                </>
              )}
              <button type="submit" className="access-cta">
                {screen === "guest" ? (busy ? "Sending…" : "Get code") :
                  pending === "verify" ? "Verifying…" : "Verify"}
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
            {screen === "code" && (
              <div className="mt-1 flex flex-wrap justify-center gap-x-6">
                <button type="button" className={textButton} onClick={() => {
                  setScreen("guest");
                  setError("");
                  setNotice("");
                  setCode("");
                }}>Change email</button>
                <button type="button" className={textButton} onClick={sendCode}>
                  {pending === "send" ? "Sending…" : "Resend code"}
                </button>
              </div>
            )}
          </fieldset>
        </form>
      )}
      <p role="status" className="mt-2 text-center text-sm text-navy/85 empty:hidden">{notice}</p>
      {error && <p role="alert" className="mt-3 text-center text-sm text-red-950">{error}</p>}
      <Rewards verifiedInvites={progress?.verified_invites} />
    </section>
  );
}
