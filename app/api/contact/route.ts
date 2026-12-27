import { contactSchema } from "@/lib/contact";
import { deliverContact, mailSettings } from "@/lib/contact-mail";
import { contentType, readJson, sameOrigin } from "@/lib/request";
import { reserve } from "@/lib/usage";

export async function POST(request: Request) {
  function respond(status: number, message: string) {
    return Response.json({ ok: status === 200, message }, {
      status, headers: { "Cache-Control": "private, no-store" },
    });
  }

  if (!sameOrigin(request)) return respond(403, "Invalid origin.");
  if (contentType(request) !== "application/json") return respond(415, "Expected JSON.");
  const body = await readJson(request, 10_240);
  if (body.status !== 200) return respond(body.status, "Check the message size and format.");
  const parsed = contactSchema.safeParse(body.data);
  if (!parsed.success) return respond(400, "Enter a valid email address and a message.");

  const config = mailSettings();
  if (!config) return respond(503, "Contact delivery is awaiting setup. Please try later.");
  const quota = await reserve(request, "contact", parsed.data.email);
  if (quota === 429) return respond(429, "Message limit reached. Please try later.");
  if (quota !== 200) return respond(503, "Contact is temporarily unavailable. Please try later.");
  try {
    await deliverContact(config, parsed.data);
    return respond(200, "Your message was accepted for delivery.");
  } catch {
    return respond(502, "We couldn’t confirm delivery. Your draft is still here.");
  }
}
