"use client";

import { useEffect, useRef, useState } from "react";
import { audioTypes, MAX_AUDIO_BYTES, MAX_RECORDING_MS } from "@/lib/voice-contract";

type Trigger = "keyboard" | "toggle" | number;
type CaptureState = { phase: "idle" } | { phase: "starting" | "listening" | "finishing"; trigger: Trigger };
type Recording = {
  trigger: Trigger;
  stream?: MediaStream;
  recorder?: MediaRecorder;
  timer?: number;
  startedAt?: number;
  finishing: boolean;
};

function releaseMicrophone(recording: Recording) {
  window.clearTimeout(recording.timer);
  recording.stream?.getTracks().forEach((track) => track.stop());
  recording.stream = undefined;
}

function stopRecording(recording: Recording) {
  try {
    if (recording.recorder && recording.recorder.state !== "inactive") recording.recorder.stop();
  } finally {
    releaseMicrophone(recording);
  }
}

function microphoneError(error: unknown) {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "SecurityError") {
      return "Microphone access was denied. Allow access in your browser and try again.";
    }
    if (error.name === "NotFoundError") return "No microphone was found. Connect one and try again.";
    if (error.name === "NotReadableError") return "The microphone is unavailable. Check whether another app is using it.";
  }
  return "The microphone couldn’t start. Try again.";
}

export function useVoiceCapture(onClip: (audio: Blob) => void, onError: (message: string) => void) {
  const [state, setState] = useState<CaptureState>({ phase: "idle" });
  const current = useRef<Recording | null>(null);

  useEffect(() => {
    function interrupt() {
      const recording = current.current;
      if (!recording || recording.finishing) return;
      current.current = null;
      stopRecording(recording);
      setState({ phase: "idle" });
    }

    function onVisibilityChange() {
      if (document.hidden) interrupt();
    }

    function onWindowBlur() {
      if (current.current?.trigger !== "toggle") interrupt();
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      const recording = current.current;
      current.current = null;
      if (recording) stopRecording(recording);
    };
  }, []);

  function cancel(trigger?: Trigger) {
    const recording = current.current;
    if (!recording || (trigger !== undefined && (recording.trigger !== trigger || recording.finishing))) return;
    current.current = null;
    stopRecording(recording);
    setState({ phase: "idle" });
  }

  function finish(recording: Recording) {
    const { recorder, trigger } = recording;
    if (current.current !== recording || recording.finishing) return;
    if (!recorder) {
      cancel(trigger);
      if (trigger !== "toggle") onError("Once you allow microphone access, hold again to record.");
      return;
    }
    if (recorder.state === "inactive") return;

    // Background throttling can delay the stop timer on mobile browsers.
    if (recording.startedAt !== undefined && performance.now() - recording.startedAt > MAX_RECORDING_MS + 1_000) {
      cancel();
      onError("The clip ran over the recording limit. Try a shorter take.");
      return;
    }
    recording.finishing = true;
    setState({ phase: "finishing", trigger });
    stopRecording(recording);
  }

  function release(trigger: Trigger) {
    const recording = current.current;
    if (recording?.trigger === trigger) finish(recording);
  }

  async function start(trigger: Trigger) {
    if (current.current) return;
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("Microphone recording needs a supported browser and a secure connection.");
      return;
    }

    const mimeType = audioTypes.find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) {
      onError("This browser doesn’t support one of Yapbit’s recording formats.");
      return;
    }

    const recording: Recording = { trigger, finishing: false };
    current.current = recording;
    setState({ phase: "starting", trigger });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recording.stream = stream;
      if (current.current !== recording) {
        releaseMicrophone(recording);
        return;
      }

      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64_000 });
      recording.recorder = recorder;
      const chunks: Blob[] = [];
      let size = 0;
      recorder.ondataavailable = (event) => {
        if (current.current !== recording || !event.data.size) return;
        size += event.data.size;
        if (size > MAX_AUDIO_BYTES) {
          cancel();
          onError("This recording is too large. Try a shorter clip.");
          return;
        }
        chunks.push(event.data);
      };
      recorder.onerror = () => {
        if (current.current !== recording) return;
        cancel();
        onError("The recording was interrupted. Try again.");
      };
      recorder.onstop = () => {
        if (current.current !== recording) return;
        current.current = null;
        releaseMicrophone(recording);
        setState({ phase: "idle" });
        if (!recording.finishing || !size) {
          onError("No audio was captured. Try recording again.");
          return;
        }
        onClip(new Blob(chunks, { type: mimeType }));
      };
      recording.startedAt = performance.now();
      recorder.start();
      recording.timer = window.setTimeout(() => finish(recording), MAX_RECORDING_MS);
      setState({ phase: "listening", trigger });
    } catch (error) {
      if (current.current !== recording) return;
      cancel();
      onError(microphoneError(error));
    }
  }

  return { state, start, release, cancel };
}
