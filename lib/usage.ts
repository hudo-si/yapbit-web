import "server-only";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

type Operation = "audio" | "retry" | "send" | "verify" | "session" | "contact";
type Limit = { bucket: string; seconds: number; ceiling: number; units: number };
const cap = z.coerce.number().int().min(0).max(1_000_000);

function daily(value: string | undefined, fallback: number) {
  return value === undefined || value.trim() === "" ? fallback : cap.safeParse(value).data ?? 0;
}

// Vercel overwrites this header. Local traffic shares a single bucket.
function clientAddress(request: Request) {
  if (process.env.VERCEL !== "1") return "local";
  const address = request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim();
  return address && isIP(address) ? address : "unknown";
}

export async function reserve(request: Request, operation: Operation, identity?: string): Promise<200 | 429 | 503> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  const secret = process.env.USAGE_HASH_SECRET?.trim() ?? "";
  if (!url || !key || secret.length < 32) {
    console.warn("[usage] Missing Supabase usage configuration or USAGE_HASH_SECRET.");
    return 503;
  }

  const limits: Limit[] = [];
  const add = (scope: string, identity: string, seconds: number, ceiling: number, units = 1) => {
    const bucket = createHmac("sha256", secret).update([scope, seconds, identity].join(":")).digest("hex");
    limits.push({ bucket, seconds, ceiling, units });
  };

  const ip = clientAddress(request);
  if (operation === "audio" || operation === "retry") {
    if (operation === "retry") {
      if (!identity) return 503;
      add("ticket", identity, 86400, 1);
    }
    add("voice", ip, 60, 5);
    add("voice", ip, 3600, 25);
    add("generations", "all", 86400, daily(process.env.VOICE_GENERATIONS_PER_DAY, 100));
    if (operation === "audio") {
      add("recordings", "all", 86400, daily(process.env.VOICE_RECORDINGS_PER_DAY, 80));
    }
    // Reserve the operator's worst-case cost before any billable request.
    const price = operation === "audio" ? process.env.VOICE_CLIP_CENTS : process.env.VOICE_RETRY_CENTS;
    const charge = daily(price, 0);
    if (!charge) {
      console.warn("[usage] Missing or invalid voice cost setting:", operation === "audio" ? "VOICE_CLIP_CENTS" : "VOICE_RETRY_CENTS");
      return 503;
    }
    add("voice-budget", "all", 86400, daily(process.env.VOICE_BUDGET_CENTS_PER_DAY, 0), charge);
  } else if (operation === "session") {
    add("session", ip, 60, 60);
  } else {
    if (!identity) return 503;
    const [perIp, perEmail] = { send: [10, 3], verify: [30, 8], contact: [5, 3] }[operation];
    add(operation + "-ip", ip, 600, perIp);
    add(operation + "-email", identity.trim().toLowerCase(), 600, perEmail);
    if (operation === "send") add("send", "all", 86400, daily(process.env.OTP_SENDS_PER_DAY, 100));
    if (operation === "contact") add("contact", "all", 86400, daily(process.env.CONTACT_SENDS_PER_DAY, 25));
  }

  try {
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    // A remote database cold start may exceed four seconds. Keep a finite
    // timeout and fail closed rather than retrying a possibly committed reservation.
    const { data, error } = await db.rpc("reserve_api_usage", { limits }).abortSignal(AbortSignal.any([
      request.signal,
      AbortSignal.timeout(15_000),
    ]));
    if (!error && data === true) return 200;
    if (error?.code === "PT429") return 429;
    // Log only the database status/code. Provider errors can contain sensitive details.
    console.warn("[usage] reserve_api_usage unavailable", {
      code: error?.code || "unknown",
      status: error ? "database error" : "unexpected response",
      ...(error?.code === "PGRST202" ? { hint: "Check the api_usage migration and PostgREST schema cache." } : {}),
    });
    return 503;
  } catch {
    console.warn("[usage] Could not reach the Supabase usage function.");
    return 503;
  }
}
