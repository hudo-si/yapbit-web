import { z } from "zod";

// Preview limits leave room for browser timing and provider upload limits.
export const MAX_RECORDING_MS = 25_000;
export const MAX_AUDIO_BYTES = 2 * 1024 * 1024;
export const MAX_TRANSCRIPT_CHARS = 5_000;

export const audioTypes = ["audio/webm", "audio/mp4", "audio/ogg"] as const;
export const audioTypeSchema = z.enum(audioTypes);
export type AudioType = z.infer<typeof audioTypeSchema>;

export const voiceOptionsSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("write"), target: z.enum(["message", "email"]) }),
  z.strictObject({ mode: z.literal("actions") }),
]);
export type VoiceOptions = z.infer<typeof voiceOptionsSchema>;

export const transcriptSchema = z.string().trim().min(1).max(MAX_TRANSCRIPT_CHARS);
export const writeOutputSchema = z.strictObject({ text: z.string().trim().min(1).max(6_000) });
export const emailOutputSchema = writeOutputSchema.extend({
  subject: z.string().trim().min(1).max(160).regex(/^[^\r\n]+$/).nullable(),
});
const schedulePhrase = z.string().trim().min(1).max(120).nullable();
export const actionsOutputSchema = z.strictObject({
  actions: z.array(z.strictObject({
    kind: z.enum(["task", "reminder"]),
    title: z.string().trim().min(1).max(240),
    date: schedulePhrase,
    time: schedulePhrase,
  })).max(15),
});

const resultSchema = z.discriminatedUnion("mode", [
  emailOutputSchema.partial({ subject: true }).extend({ mode: z.literal("write") }),
  actionsOutputSchema.extend({ mode: z.literal("actions") }),
]);
export type VoiceResult = z.infer<typeof resultSchema>;

export const voiceResponseSchema = z.discriminatedUnion("ok", [
  z.strictObject({ ok: z.literal(true), transcript: transcriptSchema, result: resultSchema }),
  z.strictObject({
    ok: z.literal(false),
    message: z.string(),
    retryable: z.boolean(),
    transcript: transcriptSchema.optional(),
    ticket: z.string().max(128).optional(),
  }),
]);
export type VoiceResponse = z.infer<typeof voiceResponseSchema>;
