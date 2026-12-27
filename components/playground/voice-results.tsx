import { useEffect, useRef } from "react";
import { ArrowUp, Bell, Check, Circle, ListTodo, MessageCircle, Trash2, Undo2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { VoiceResult } from "@/lib/voice-contract";
import type { PlaygroundPhase } from "./recording-controls";

export type WritingFormat = "message" | "email";
export type EmailDraft = { to: string; subject: string; body: string };
export type ActionItems = Extract<VoiceResult, { mode: "actions" }>["actions"];

type WriteComposerProps = {
  format: WritingFormat;
  busy: boolean;
  message: string;
  email: EmailDraft;
  sentMessages: string[];
  sentEmail: EmailDraft | null;
  onSend: () => void;
  onRestoreEmail: () => void;
  onMessageChange: (message: string) => void;
  onEmailChange: (draft: EmailDraft) => void;
};

function GmailIcon() {
  return (
    <svg aria-hidden="true" width="22" height="18" viewBox="0 0 24 18">
      <path fill="#4285f4" d="M0 4h5v14H2a2 2 0 0 1-2-2Z" />
      <path fill="#34a853" d="M19 4h5v12a2 2 0 0 1-2 2h-3Z" />
      <path fill="#ea4335" d="M5 1.5 12 7l7-5.5V8l-7 5-7-5Z" />
      <path fill="#c5221f" d="M0 4.5V2.8A2.75 2.75 0 0 1 4.4.55L5 1v7Z" />
      <path fill="#fbbc04" d="M24 4.5V2.8A2.75 2.75 0 0 0 19.6.55L19 1v7Z" />
    </svg>
  );
}

export function FormatSwitch({ format, busy, onChange }: {
  format: WritingFormat;
  busy: boolean;
  onChange: (format: WritingFormat) => void;
}) {
  return (
    <fieldset disabled={busy} className="format-switch">
      <legend className="sr-only">Writing format</legend>
      {(["message", "email"] as const).map((value) => (
        <label key={value}>
          <input type="radio" name="playground-writing-format" className="sr-only"
            checked={format === value} onChange={() => onChange(value)} />
          <span>
            {value === "message" ? (
              <><span className="grid size-6 place-items-center rounded-[7px] bg-linear-to-b from-[#64ee75] to-[#14b942]">
                <MessageCircle aria-hidden="true" size={17} fill="white" stroke="white" />
              </span>Messages</>
            ) : (
              <><span className="grid size-6 place-items-center rounded-[7px] bg-white"><GmailIcon /></span>Gmail</>
            )}
          </span>
        </label>
      ))}
    </fieldset>
  );
}

function Messages({ message, sentMessages, busy, onMessageChange, onSend }: WriteComposerProps) {
  const log = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const thread = log.current;
    if (!thread) return;
    const showLatest = () => { thread.scrollTop = thread.scrollHeight; };
    showLatest();
    const observer = new ResizeObserver(showLatest);
    observer.observe(thread);
    return () => observer.disconnect();
  }, [sentMessages.length]);

  function send() {
    if (!busy && message.trim()) onSend();
  }

  return (
    <>
      <div className="flex items-center gap-2.5 border-b border-black/6 bg-[#f6f6f9] px-4 py-2.5 sm:px-5 sm:py-3">
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-linear-to-b from-[#9aaecb] to-[#5d729a] text-lg text-white">M</span>
        <h3 className="text-lg">Maya</h3>
        <span className="ml-auto text-sm text-[#626571]">iMessage demo</span>
      </div>
      <div role="log" aria-label="Conversation with Maya" ref={log} tabIndex={0}
        className="message-thread">
        <p className="bubble outgoing"><span className="sr-only">You: </span>Free later today?</p>
        <p className="bubble incoming"><span className="sr-only">Maya: </span>What time should we meet?</p>
        {sentMessages.map((text, index) => (
          <motion.p key={index} className="bubble outgoing"
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: .96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: .2 }}>
            <span className="sr-only">You: </span>{text}
          </motion.p>
        ))}
      </div>
      <div className="message-field">
        <textarea
          aria-label="Message to Maya" rows={1} value={message} readOnly={busy}
          placeholder="iMessage" enterKeyHint="send"
          onChange={(event) => onMessageChange(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (!event.repeat) send();
          }}
        />
        <button type="button" aria-label="Send message in demo" disabled={busy || !message.trim()}
          className="grid size-11 shrink-0 sm:size-10 place-items-center rounded-full bg-[#007aff] text-white hover:bg-[#0068db] disabled:bg-[#c6c8ce]"
          onClick={send}>
          <ArrowUp aria-hidden="true" strokeWidth={3} size={23} />
        </button>
      </div>
    </>
  );
}

function Gmail({ email, sentEmail, busy, onEmailChange, onSend, onRestoreEmail }: WriteComposerProps) {
  const empty = !email.to && !email.subject && !email.body;
  return (
    <form className="gmail-demo" onSubmit={(event) => {
      event.preventDefault();
      if (!busy && email.body.trim()) onSend();
    }}>
      <div className="flex min-h-12 items-center gap-2 bg-[#f2f6fc] px-3 sm:gap-3 sm:px-5">
        <GmailIcon />
        <h3>New message</h3>
        <span className="ml-auto text-sm text-[#535966] max-[360px]:sr-only">Gmail demo</span>
      </div>
      <label>To
        <input type="email" multiple required autoComplete="off" value={email.to} readOnly={busy}
          placeholder="maya@example.com"
          onChange={(event) => onEmailChange({ ...email, to: event.currentTarget.value })} />
      </label>
      <label>Subject
        <input type="text" value={email.subject} readOnly={busy}
          onChange={(event) => onEmailChange({ ...email, subject: event.currentTarget.value })} />
      </label>
      <textarea aria-label="Email body" placeholder="Write your email…" value={email.body} readOnly={busy}
        onChange={(event) => onEmailChange({ ...email, body: event.currentTarget.value })} />
      <div className="flex items-center justify-between gap-2 px-4 pb-3 sm:px-5">
        <button type="submit" disabled={busy || !email.body.trim()} aria-label="Send email in demo"
          className="min-h-11 rounded-full bg-[#0b57d0] px-6 text-white hover:bg-[#0842a0] disabled:opacity-55">Send</button>
        <button type="button" aria-label="Discard email draft" disabled={busy || empty}
          onClick={() => onEmailChange({ to: "", subject: "", body: "" })}
          className="grid size-11 place-items-center rounded-full hover:bg-black/5 disabled:opacity-40">
          <Trash2 aria-hidden="true" size={18} />
        </button>
      </div>
      {sentEmail && empty && (
        <div role="status" className="flex items-center justify-between gap-3 bg-[#303134] px-4 text-sm text-white">
          <span className="truncate">Sent in demo to {sentEmail.to}</span>
          <button type="button" disabled={busy} onClick={onRestoreEmail}
            className="inline-flex min-h-11 items-center gap-1.5 text-[#a8c7fa]">
            <Undo2 size={16} aria-hidden="true" />Undo
          </button>
        </div>
      )}
    </form>
  );
}

export function WriteComposer(props: WriteComposerProps) {
  return props.format === "message" ? <Messages {...props} /> : <Gmail {...props} />;
}

export function ActionCards({ actions, phase, completed, onToggle }: {
  actions: ActionItems | null;
  phase: PlaygroundPhase;
  completed: number[];
  onToggle: (index: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const capturing = phase === "listening" || phase === "processing" || phase === "preview";
  return (
    <>
      <h3 className="flex items-center gap-2.5 border-b border-black/5 bg-[#f2f6fc] px-4 py-3 sm:px-5 sm:py-4 sm:text-lg">
        <ListTodo aria-hidden="true" size={21} className="text-blue" />Tasks &amp; reminders
      </h3>
      {capturing || !actions?.length ? (
        <div className="grid flex-1 place-content-center justify-items-center gap-4 px-6 text-center text-balance text-[#46546a]">
          <Bell aria-hidden="true" size={30} className="text-blue" strokeWidth={1.5} />
          {capturing ? <p role="status">{phase === "listening" ? "Listening for tasks…" : "Organizing your tasks…"}</p>
            : <p>{actions ? "No tasks found. Try another take." : "Your tasks and reminders will appear here."}</p>}
        </div>
      ) : (
        <ul aria-label="Extracted actions" className="flex-1 space-y-2 overflow-y-auto bg-[#f6f9fe] p-3 sm:p-4">
          {actions.map((action, index) => {
            const delay = reduceMotion ? 0 : Math.min(index, 5) * .13;
            return (
              <motion.li key={index}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : .38, delay }}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl bg-white px-3 py-2.5 shadow-xs sm:gap-3 sm:py-3">
                  <input type="checkbox" className="peer sr-only" checked={completed.includes(index)} onChange={() => onToggle(index)} />
                  <Circle aria-hidden="true" size={21} className="mt-0.5 shrink-0 rounded-full text-blue peer-checked:hidden peer-focus-visible:ring-2" />
                  <Check aria-hidden="true" size={21} className="mt-0.5 hidden shrink-0 rounded-full bg-blue p-1 text-white peer-checked:block peer-focus-visible:ring-2" />
                  <span className="min-w-0 wrap-anywhere peer-checked:text-slate-500 peer-checked:line-through">
                    <span className="sr-only">{action.kind}: </span>{action.title}
                    {(action.date || action.time) && (
                      <motion.span className="mt-1 flex items-center gap-1.5 text-sm text-blue"
                        initial={reduceMotion ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : .28, delay: delay + .22 }}>
                        <Bell size={14} aria-hidden="true" className="shrink-0" />
                        {[action.date, action.time].filter(Boolean).join(" ")}
                      </motion.span>
                    )}
                  </span>
                </label>
              </motion.li>
            );
          })}
        </ul>
      )}
    </>
  );
}
