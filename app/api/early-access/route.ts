import { contentType, readJson, sameOrigin } from "@/lib/request";
import { reserve } from "@/lib/usage";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { accessRequest, progressSchema, type AccessResponse } from "@/lib/referrals";

export async function POST(request: Request) {
  const headers = new Headers({ "Cache-Control": "private, no-store" });
  function respond(data: AccessResponse, status = 200) {
    return Response.json(data, { status, headers });
  }
  function fail(message: string, status = 503) {
    return respond({ state: "error", message }, status);
  }

  if (!sameOrigin(request)) return fail("Invalid origin.", 403);
  if (contentType(request) !== "application/json") return fail("Expected a JSON request.", 415);
  const body = await readJson(request, 4096);
  if (body.status !== 200) return fail("Check your signup details.", body.status);
  const parsed = accessRequest.safeParse(body.data);
  if (!parsed.success) return fail("Check your email address or verification code.", 400);
  const input = parsed.data;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) {
    if (input.action === "status") return respond({ state: "guest" });
    return fail("Email verification is awaiting setup. Please try again later.");
  }

  try {
    const jar = await cookies();
    if (input.action === "status" && !jar.getAll().some(({ name }) => name.startsWith("sb-") && name.includes("-auth-token"))) {
      return respond({ state: "guest" });
    }
    const result = "email" in input
      ? await reserve(request, input.action, input.email)
      : await reserve(request, "session");
    if (result === 429) return fail("Too many requests. Please wait before trying again.", 429);
    if (result !== 200) return fail("Early access is temporarily unavailable. Try again later.");

    const protocol = new URL(request.url).protocol;
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(changes, responseHeaders) {
          for (const { name, value, options } of changes) {
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              secure: protocol === "https:",
              sameSite: "lax",
            });
          }
          for (const [name, value] of Object.entries(responseHeaders)) headers.set(name, value);
        },
      },
    });

    if (input.action === "send") {
      const { error } = await supabase.auth.signInWithOtp({
        email: input.email,
        options: { shouldCreateUser: true, data: input.ref ? { yapbit_ref: input.ref } : {} },
      });
      if (error?.status === 429) return fail("Please wait before requesting another code.", 429);
      if (error) return fail("We couldn’t send a code. Try again later.");
      return respond({ state: "sent" });
    }

    if (input.action === "signout") {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) return fail("Couldn’t sign out. Try again.");
      return respond({ state: "guest" });
    }

    if (input.action === "verify") {
      const { data, error } = await supabase.auth.verifyOtp({
        type: "email", email: input.email, token: input.code,
      });
      if (error?.status === 429) return fail("Too many attempts. Please wait and try again.", 429);
      if (error && error.status && error.status < 500) {
        return fail("That code is invalid or expired. Check your email or request another code.", 400);
      }
      if (error || !data.session || !data.user?.email_confirmed_at) {
        return fail("We couldn’t verify your email. Please try again.");
      }
    } else {
      const { data, error } = await supabase.auth.getUser();
      if (error?.name === "AuthSessionMissingError" || error?.status === 401 || error?.status === 403) {
        return respond({ state: "guest" });
      }
      if (error) return fail("Couldn’t check your session. Try again.");
      if (!data.user?.email_confirmed_at) return respond({ state: "guest" });
    }

    const { data, error } = await supabase.rpc("early_access_progress").single();
    const progress = progressSchema.safeParse(data);
    if (error || !progress.success) {
      return respond({ state: "error", verified: true, message: "Your email is verified. We couldn’t load your link." }, 503);
    }
    return respond({ state: "member", progress: progress.data });
  } catch {
    return fail("Early access is temporarily unavailable. Please try again.");
  }
}
