import { useEffect, useEffectEvent, useId, useRef, useState, type RefObject } from "react";
import { LoaderCircle, Mic, Space, Square } from "lucide-react";
import { MAX_RECORDING_MS } from "@/lib/voice-contract";
import type { useVoiceCapture } from "@/components/playground/use-voice-capture";

const statusText = {
  idle: `Up to ${MAX_RECORDING_MS / 1_000}s per take`,
  starting: "Opening the microphone…",
  listening: "Listening…",
  processing: "Processing your recording…",
  preview: "Playing example…",
  result: "Result ready",
  example: "Example loaded",
  error: "Couldn’t finish this take",
};

export type PlaygroundPhase = keyof typeof statusText;
type Capture = ReturnType<typeof useVoiceCapture>;

function TakeTimer() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => {
      setSeconds(Math.floor((performance.now() - start) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <span className="tabular-nums">{seconds}s / {MAX_RECORDING_MS / 1000}s</span>;
}

type RecordingControlsProps = {
  panel: RefObject<HTMLDivElement | null>;
  capture: Capture;
  phase: PlaygroundPhase;
  onStart: (trigger: Parameters<Capture["start"]>[0]) => void;
  onCancel: () => void;
  error?: { message: string; transcript?: string };
  onRetry?: () => void;
};

export function RecordingControls({ panel, capture, phase, onStart, onCancel, error, onRetry }: RecordingControlsProps) {
  const hintId = useId();
  const { state } = capture;
  const active = state.phase !== "idle";
  const toggled = active && state.trigger === "toggle";
  const processing = phase === "processing" || phase === "preview";
  const busy = active || processing;
  const holdUnavailable = processing || toggled;
  const toggleUnavailable = processing || (active && !toggled);
  const MicIcon = processing ? LoaderCircle : Mic;
  const mic = useRef<HTMLButtonElement>(null);

  // Space is a page shortcut only when the demo is on screen and no other
  // control needs the keystroke. Always release the original take on keyup.
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape" && busy) {
      event.preventDefault();
      onCancel();
      return;
    }
    if (event.code !== "Space" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (active && state.trigger === "keyboard") {
      event.preventDefault();
      return;
    }
    if (event.repeat || busy || !document.hasFocus()) return;
    const target = event.target;
    const selectedMode = target instanceof HTMLInputElement && target.type === "radio" &&
      target.checked && target.name.startsWith("playground-");
    if (target instanceof HTMLElement && target !== mic.current && !selectedMode &&
      (target.isContentEditable || target.closest("input,textarea,select,button,a,summary,[role=button],[tabindex='0']"))) return;
    const rect = panel.current?.getBoundingClientRect();
    if (target !== mic.current && (!rect || rect.bottom < innerHeight * .3 || rect.top > innerHeight * .7)) return;
    event.preventDefault();
    onStart("keyboard");
  });

  const handleKeyUp = useEffectEvent((event: KeyboardEvent) => {
    if (event.code === "Space") capture.release("keyboard");
  });

  useEffect(() => {
    const down = (event: KeyboardEvent) => handleKeyDown(event);
    const up = (event: KeyboardEvent) => handleKeyUp(event);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  function toggle() {
    if (toggleUnavailable) return;
    if (toggled) capture.release("toggle");
    else onStart("toggle");
  }

  return (
    <div className="voice-controls" data-phase={phase}>
      <button
        ref={mic}
        type="button"
        className="hold-button"
        aria-label="Hold to speak"
        aria-describedby={hintId}
        aria-keyshortcuts="Space"
        aria-disabled={holdUnavailable}
        onPointerDown={(event) => {
          if (event.button !== 0 || !event.isPrimary || busy) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          onStart(event.pointerId);
        }}
        onPointerUp={(event) => capture.release(event.pointerId)}
        onPointerCancel={(event) => capture.cancel(event.pointerId)}
        onLostPointerCapture={(event) => capture.cancel(event.pointerId)}
        onContextMenu={(event) => event.preventDefault()}
        onBlur={() => capture.cancel("keyboard")}
        onClick={(event) => {
          if (!holdUnavailable && event.detail === 0) toggle();
        }}
      >
        <span className="playground-mic">
          {phase === "listening" ? (
            <span className="listening-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>
          ) : (
            <MicIcon aria-hidden="true" size={25} strokeWidth={1.65} className={processing ? "motion-safe:animate-spin" : ""} />
          )}
        </span>
        <span className="hold-instruction">
          {processing ? (phase === "preview" ? "Playing example…" : "Processing…") : toggled ? statusText[phase] : (
            <>
              <span>{active ? "Release" : "Hold"}</span>
              <kbd><Space size={18} aria-hidden="true" />Space</kbd>
              <span>{active ? "to finish" : "to speak"}</span>
            </>
          )}
        </span>
      </button>
      <div id={hintId} className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 text-sm text-ice">
        <span role="status" className={processing || toggled ? "sr-only" : undefined}>{statusText[phase]}</span>
        {phase === "listening" && <TakeTimer />}
        {!toggleUnavailable && (
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5 underline underline-offset-4" onClick={toggle}>
            {toggled && <Square size={10} fill="currentColor" aria-hidden="true" />}
            {toggled ? "Stop recording" : "Start recording"}
          </button>
        )}
        {busy && (
          <button type="button" className="inline-flex min-h-11 items-center gap-1.5" onClick={onCancel}>
            <kbd aria-hidden="true" className="hidden rounded-md border border-ice/40 px-1.5 py-0.5 font-sans text-xs sm:block">Esc</kbd>
            Cancel
          </button>
        )}
      </div>
      {error && (
        <div className="mt-2 w-full max-w-sm space-y-2 rounded-xl border border-rose-200/20 bg-rose-200/8 p-3 text-start text-sm text-rose-50">
          <p role="alert" className="break-words">{error.message}</p>
          {error.transcript && (
            <details className="text-ice/90">
              <summary className="w-fit cursor-pointer">Transcript</summary>
              <p className="mt-2 whitespace-pre-wrap break-words">{error.transcript}</p>
            </details>
          )}
          {onRetry && <button type="button" className="min-h-11 rounded-lg font-medium text-ice underline" onClick={onRetry}>Try again</button>}
        </div>
      )}
    </div>
  );
}
