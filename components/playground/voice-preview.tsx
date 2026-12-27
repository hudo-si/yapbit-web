"use client";

import { useEffect, useRef, useState } from "react";
import { ListChecks, PenLine, Play, RotateCcw } from "lucide-react";
import { voiceResponseSchema, type VoiceOptions } from "@/lib/voice-contract";
import { useVoiceCapture } from "@/components/playground/use-voice-capture";
import { RecordingControls, type PlaygroundPhase } from "@/components/playground/recording-controls";
import {
  ActionCards,
  WriteComposer,
  FormatSwitch,
  type ActionItems,
  type EmailDraft,
  type WritingFormat,
} from "@/components/playground/voice-results";

type Output = WritingFormat | "actions";
type VoiceInput = Blob | { transcript: string; ticket: string };
type View =
  | { phase: "idle" | "processing" | "result" | "example" }
  | { phase: "error"; message: string; retry?: VoiceInput; transcript?: string };

const modes = [
  { value: "write", label: "Write", icon: PenLine },
  { value: "actions", label: "Actions", icon: ListChecks },
] as const;

const examples = {
  message: "Hey Maya, let’s meet today around 6:30… no, sorry, 7:30.",
  email: "Hey Maya, um, could you send me the latest proposal by Friday? Thanks!",
  actions: "Call Mom tomorrow at three, finish the slides and pick up groceries.",
};

export function VoicePlayground() {
  const [mode, setMode] = useState<VoiceOptions["mode"]>("write");
  const [format, setFormat] = useState<WritingFormat>("message");
  const panel = useRef<HTMLDivElement>(null);
  const [sentMessages, setSentMessages] = useState<string[]>([]);
  const [sentEmail, setSentEmail] = useState<EmailDraft | null>(null);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState<EmailDraft>({ to: "", subject: "", body: "" });
  const [actions, setActions] = useState<{ items: ActionItems; take: number } | null>(null);
  const [completed, setCompleted] = useState<number[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const exampleTimer = useRef<number | undefined>(undefined);
  const [views, setViews] = useState<Partial<Record<Output, View>>>({});
  const request = useRef<AbortController | null>(null);

  const output = mode === "actions" ? "actions" : format;
  const view = views[output] ?? { phase: "idle" };
  const options: VoiceOptions = mode === "actions" ? { mode } : { mode, target: format };
  const capture = useVoiceCapture(
    (audio) => void submit(audio),
    (message) => setView({ phase: "error", message }),
  );
  const phase: PlaygroundPhase = previewing ? "preview" : capture.state.phase === "finishing" ? "processing"
    : capture.state.phase !== "idle" ? capture.state.phase : view.phase;
  const busy = previewing || capture.state.phase !== "idle" || view.phase === "processing";
  const hasOutput = output === "message" ? message : output === "email" ? email.body : Boolean(actions?.items.length);
  const hasData = sentMessages.length || sentEmail || message || email.to || email.subject || email.body || actions ||
    Object.values(views).some((value) => value?.phase === "error" || value?.phase === "result" || value?.phase === "example");
  const retry = view.phase === "error" ? view.retry : undefined;

  useEffect(() => () => {
    window.clearTimeout(exampleTimer.current);
    request.current?.abort();
  }, []);

  function clearPlayground() {
    setSentMessages([]);
    setSentEmail(null);
    setMessage("");
    setEmail({ to: "", subject: "", body: "" });
    setActions(null);
    setCompleted([]);
    setViews({});
  }

  function showExample() {
    if (busy || hasOutput) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      insertExample();
      return;
    }
    setView({ phase: "idle" });
    setPreviewing(true);
    exampleTimer.current = window.setTimeout(() => {
      setPreviewing(false);
      insertExample();
    }, 900);
  }

  function insertExample() {
    if (output === "actions") {
      setCompleted([]);
      setActions({ take: 1, items: [
        { kind: "reminder", title: "Call Mom", date: "Tomorrow", time: "at three" },
        { kind: "task", title: "Finish the slides", date: null, time: null },
        { kind: "task", title: "Pick up groceries", date: null, time: null },
      ] });
    } else if (output === "email") {
      setEmail((draft) => ({
        ...draft, to: draft.to || "maya@example.com", subject: draft.subject || "Latest proposal",
        body: "Hi Maya,\n\nCould you send me the latest proposal by Friday?\n\nThanks!",
      }));
    } else {
      setMessage("Hey Maya, let’s meet today at 7:30.");
    }
    setView({ phase: "example" });
  }

  function sendPreview() {
    if (busy) return;
    if (format === "message" && message.trim()) {
      setSentMessages((previous) => [...previous, message.trim()]);
      setMessage("");
    } else if (format === "email" && email.to.trim() && email.body.trim()) {
      setSentEmail(email);
      setEmail({ to: "", subject: "", body: "" });
    } else return;
    setView({ phase: "idle" });
  }

  function setView(next: View) {
    setViews((previous) => ({ ...previous, [output]: next }));
  }

  async function submit(input: VoiceInput) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setView({ phase: "processing" });
    const query = new URLSearchParams({ ...options });
    const isTranscript = !(input instanceof Blob);
    try {
      const response = await fetch(`/api/voice?${query}`, {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": isTranscript ? "application/json" : input.type },
        body: isTranscript ? JSON.stringify(input) : input,
      });
      const data = voiceResponseSchema.parse(await response.json());
      if (controller.signal.aborted) return;
      if (!data.ok) {
        setView({
          phase: "error",
          message: data.message,
          retry: data.retryable ? (data.transcript && data.ticket ? { transcript: data.transcript, ticket: data.ticket } : input) : undefined,
          transcript: data.transcript ?? (isTranscript ? input.transcript : undefined),
        });
      } else if (response.ok && data.result.mode === options.mode) {
        const result = data.result;
        if (result.mode === "actions") {
          setCompleted([]);
          setActions((previous) => ({ items: result.actions, take: (previous?.take ?? 0) + 1 }));
        } else if (format === "email") {
          setEmail((previous) => ({
            ...previous, subject: previous.subject || result.subject || "", body: result.text,
          }));
        } else setMessage(result.text);
        setView({ phase: "result" });
      } else {
        throw new Error("Unexpected voice response");
      }
    } catch {
      if (!controller.signal.aborted) {
        setView({
          phase: "error",
          message: "Couldn’t reach the voice service. Try again.",
          retry: input,
          transcript: isTranscript ? input.transcript : undefined,
        });
      }
    } finally {
      if (request.current === controller) request.current = null;
    }
  }

  function start(trigger: Parameters<typeof capture.start>[0]) {
    if (busy) return;
    setView({ phase: "idle" });
    void capture.start(trigger);
  }

  function cancel() {
    window.clearTimeout(exampleTimer.current);
    setPreviewing(false);
    capture.cancel();
    request.current?.abort();
    request.current = null;
    setView({ phase: "idle" });
  }

  return (
    <section id="playground" aria-labelledby="playground-heading" className="mx-auto max-w-[62rem] text-white">
      <header className="flex flex-col items-center gap-4 pb-4 sm:gap-6 sm:pb-8">
        <h2 id="playground-heading" className="section-title">Try Yapbit</h2>
        <fieldset disabled={busy} className="mode-switch">
          <legend className="sr-only">Playground mode</legend>
          {modes.map(({ value, label, icon: Icon }) => (
            <label key={value}>
              <input
                type="radio"
                name="playground-mode"
                className="sr-only"
                checked={mode === value}
                onChange={() => setMode(value)}
              />
              <span><Icon aria-hidden="true" size={19} strokeWidth={1.65} />{label}</span>
            </label>
          ))}
        </fieldset>
      </header>

      <div ref={panel} data-phase={phase} className="voice-playground">
        <div className="flex min-w-0 flex-col items-center justify-center gap-2 px-1 pt-1 text-center sm:gap-3 sm:px-2 sm:py-2 md:gap-6 md:px-5">
          {mode === "write" && <FormatSwitch format={format} busy={busy} onChange={setFormat} />}
          <div className="space-y-2 md:space-y-3">
            <p className="hidden text-sm text-ice/90 sm:block md:text-base">Try saying</p>
            <p className="max-w-sm text-[17px] leading-snug text-balance tracking-[-.025em] sm:text-lg sm:tracking-[-.035em] md:text-2xl">
              “{examples[output]}”
            </p>
          </div>
          {hasOutput ? (
            <p role="status" className="grid min-h-11 place-items-center text-sm text-ice">
              {mode === "actions" ? "Check off a task to try it." : "Edit your draft before sending."}
            </p>
          ) : (
            <button type="button" disabled={busy} onClick={showExample} className="example-button">
              <Play size={15} aria-hidden="true" fill="currentColor" />{previewing ? "Playing example…" : "Use example"}
            </button>
          )}
        </div>

        <div className="scenario" data-output={output}>
          {mode === "write" ? (
            <WriteComposer
              format={format}
              busy={busy}
              message={message}
              email={email}
              sentMessages={sentMessages}
              sentEmail={sentEmail}
              onSend={sendPreview}
              onMessageChange={(text) => {
                setMessage(text);
                if (!text && view.phase !== "error") setView({ phase: "idle" });
              }}
              onEmailChange={(draft) => {
                setSentEmail(null);
                setEmail(draft);
                if (!draft.to && !draft.subject && !draft.body) setView({ phase: "idle" });
              }}
              onRestoreEmail={() => {
                if (!sentEmail || busy) return;
                setEmail(sentEmail);
                setSentEmail(null);
              }}
            />
          ) : (
            <ActionCards key={actions?.take} actions={actions?.items ?? null} phase={phase}
              completed={completed} onToggle={(index) => setCompleted((previous) =>
                previous.includes(index) ? previous.filter((item) => item !== index) : [...previous, index]
              )} />
          )}
        </div>
      </div>

      <RecordingControls
        panel={panel}
        capture={capture}
        phase={phase}
        onStart={start}
        onCancel={cancel}
        error={phase === "error" && view.phase === "error" ? view : undefined}
        onRetry={retry === undefined ? undefined : () => void submit(retry)}
      />

      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 text-center text-sm text-balance text-ice sm:mt-3 sm:gap-x-5">
        <p>{mode === "write" ? "Demo only. No messages or emails are delivered." : "Tasks stay in this demo."}</p>
        <a href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">Voice privacy</a>
        {hasData && (
          <button
            type="button" disabled={busy} onClick={clearPlayground}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg hover:underline disabled:opacity-50"
          >
            <RotateCcw size={14} aria-hidden="true" />Clear playground
          </button>
        )}
      </div>
    </section>
  );
}
