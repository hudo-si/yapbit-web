import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { contentType, readBody, sameOrigin } from "@/lib/request";
import { reserve } from "@/lib/usage";
import { z } from "zod";
import {
  audioTypeSchema,
  MAX_AUDIO_BYTES,
  MAX_TRANSCRIPT_CHARS,
  transcriptSchema,
  voiceOptionsSchema,
  type AudioType,
  type VoiceResponse,
} from "@/lib/voice-contract";
import { getLlmConfig, processTranscript, transcribeAudio } from "@/lib/voice";

const retrySchema = z.strictObject({
  transcript: transcriptSchema,
  ticket: z.string().regex(/^\d{13}\.[a-f0-9-]{36}\.[a-f0-9]{64}$/),
});

// Only transcripts returned after a generation failure can be retried.
function signature(payload: string, transcript: string, options: unknown) {
  return createHmac("sha256", process.env.USAGE_HASH_SECRET!.trim())
    .update(JSON.stringify(["voice-retry", payload, transcript, options])).digest("hex");
}

function validRetry(ticket: string, transcript: string, options: unknown) {
  const [issued, id, mac] = ticket.split(".");
  const age = Date.now() - Number(issued);
  if (!process.env.USAGE_HASH_SECRET?.trim() || age < 0 || age > 600_000) return false;
  const expected = signature(`${issued}.${id}`, transcript, options);
  return timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(expected, "hex"));
}
const MAX_RETRY_BYTES = 6 * MAX_TRANSCRIPT_CHARS + 1_024;

const signatures: Record<AudioType, { offset: number; bytes: number[] }> = {
  "audio/webm": { offset: 0, bytes: [0x1a, 0x45, 0xdf, 0xa3] },
  "audio/mp4": { offset: 4, bytes: [0x66, 0x74, 0x79, 0x70] },
  "audio/ogg": { offset: 0, bytes: [0x4f, 0x67, 0x67, 0x53] },
};

export async function POST(request: Request) {
  const started = performance.now();
  const timings: string[] = [];

  async function measure<T>(stage: "quota" | "stt" | "llm", work: () => Promise<T>) {
    const start = performance.now();
    try {
      return await work();
    } finally {
      timings.push(`${stage};dur=${Math.round(performance.now() - start)}`);
    }
  }

  function respond(data: VoiceResponse, status = 200) {
    return Response.json(data, {
      status,
      headers: {
        "cache-control": "no-store",
        "server-timing": [...timings, `total;dur=${Math.round(performance.now() - started)}`].join(", "),
      },
    });
  }

  function fail(message: string, status: number, retryable = false, transcript?: string, ticket?: string) {
    return respond({ ok: false, message, retryable, transcript, ticket }, status);
  }

  if (!sameOrigin(request)) return fail("Invalid origin.", 403);
  const query = new URL(request.url).searchParams;
  const options = voiceOptionsSchema.safeParse(Object.fromEntries(query));
  if (!options.success || query.size !== Object.keys(options.data).length) {
    return fail("Choose a voice mode and, for Write, a format.", 400);
  }

  const type = contentType(request);
  const inputType = type === "application/json" ? "transcript" : audioTypeSchema.safeParse(type).data;
  if (!inputType) return fail("This recording format is unsupported.", 415);

  let body: Awaited<ReturnType<typeof readBody>>;
  try {
    body = await readBody(request, inputType === "transcript" ? MAX_RETRY_BYTES : MAX_AUDIO_BYTES);
  } catch {
    return fail("The upload was interrupted. Try again.", 400, true);
  }
  if (!body) return fail("This upload is too large. Try a shorter recording.", 413);

  let transcript = "";
  let ticket: string | undefined;
  if (inputType === "transcript") {
    try {
      const retry = retrySchema.parse(JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body)));
      transcript = retry.transcript;
      ticket = retry.ticket;
      if (!validRetry(ticket, transcript, options.data)) {
        return fail("This retry has expired. Make a new recording.", 400);
      }
    } catch {
      return fail("A valid transcript is required to retry.", 400);
    }
  } else {
    // The recorder sends the container as recorded, including its header.
    const { offset, bytes } = signatures[inputType];
    if (!bytes.every((byte, index) => body[offset + index] === byte)) {
      return fail("No readable audio was captured. Try recording again.", 400);
    }
  }

  const llm = getLlmConfig();
  if (!llm) return fail("The voice service is awaiting setup.", 503, true, transcript || undefined);

  const sarvamKey = process.env.SARVAM_API_KEY?.trim();
  if (inputType !== "transcript" && !sarvamKey) return fail("The voice service is awaiting setup.", 503, true);
  const quota = await measure("quota", () => reserve(request, ticket ? "retry" : "audio", ticket));
  if (quota === 429) return fail("The voice limit has been reached. Please try later.", 429, true);
  if (quota !== 200) return fail("The voice service is temporarily unavailable. Try later.", 503, true);

  if (inputType !== "transcript" && sarvamKey) {
    try {
      const audio = new Blob([body], { type: inputType });
      transcript = await measure("stt", () => transcribeAudio(audio, inputType, sarvamKey, request.signal));
    } catch {
      return fail("The recording couldn’t be transcribed. Try again or make a new recording.", 502, true);
    }
    if (!transcript) return fail("No speech was detected. Try speaking closer to your microphone.", 422);
  }

  try {
    const result = await measure("llm", () => processTranscript(transcript, options.data, llm, request.signal));
    return respond({ ok: true, transcript, result });
  } catch {
    const payload = `${Date.now()}.${randomUUID()}`;
    const proof = `${payload}.${signature(payload, transcript, options.data)}`;
    return fail("The transcript is ready, but the result couldn’t be prepared. Try again.", 502, true, transcript, proof);
  }
}
