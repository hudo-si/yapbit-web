import "server-only";
import { connect } from "node:tls";
import { createInterface } from "node:readline";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { contactSubject, type ContactInput } from "@/lib/contact";

const settings = z.object({
  host: z.hostname(),
  port: z.coerce.number().int().min(1).max(65_535),
  user: z.string().min(1).max(254).regex(/^[^\0\r\n]+$/),
  password: z.string().min(1).max(512).regex(/^[^\0\r\n]+$/),
  from: z.email().max(254),
  to: z.email().max(254),
});

export function mailSettings() {
  return settings.safeParse({
    host: process.env.SMTP_HOST?.trim(),
    port: process.env.SMTP_PORT?.trim() || 465,
    user: process.env.SMTP_USER,
    password: process.env.SMTP_PASSWORD,
    from: process.env.SMTP_FROM?.trim(),
    to: process.env.CONTACT_EMAIL?.trim(),
  }).data;
}

// Single recipient, implicit TLS, AUTH PLAIN. Never put user text in SMTP commands.
export async function deliverContact(config: z.infer<typeof settings>, input: ContactInput) {
  const domain = config.from.split("@")[1];
  const text = input.name ? `${input.name}\n\n${input.message}` : input.message;
  const body = Buffer.from(text, "utf8").toString("base64").match(/.{1,76}/g);
  if (!body) throw new Error("Empty message");
  const message = [
    `From: Yapbit <${config.from}>`,
    `To: ${config.to}`,
    `Reply-To: ${input.email}`,
    `Subject: ${contactSubject(input)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    ...body,
    ".",
  ].join("\r\n");

  const socket = connect({
    host: config.host, servername: config.host, port: config.port,
    minVersion: "TLSv1.2", rejectUnauthorized: true,
  });
  const deadline = setTimeout(() => socket.destroy(), 10_000);
  const lines = createInterface({ input: socket, crlfDelay: Infinity });
  const replies = lines[Symbol.asyncIterator]();
  async function expect(code: number, command?: string) {
    if (command) socket.write(command + "\r\n");
    const extensions: string[] = [];
    for (let i = 0; i < 64; i++) {
      const { value, done } = await replies.next();
      if (done || value.length > 1024 || !value.startsWith(String(code))) break;
      extensions.push(value.slice(4));
      if (value[3] === " " || value.length === 3) return extensions;
      if (value[3] !== "-") break;
    }
    throw new Error("Unexpected SMTP response");
  }

  try {
    await expect(220);
    const features = await expect(250, `EHLO ${domain}`);
    if (!features.some((feature) => /^AUTH .*\bPLAIN\b/i.test(feature))) {
      throw new Error("Unsupported SMTP authentication");
    }
    const credentials = Buffer.from(`\0${config.user}\0${config.password}`).toString("base64");
    await expect(235, `AUTH PLAIN ${credentials}`);
    await expect(250, `MAIL FROM:<${config.from}>`);
    await expect(250, `RCPT TO:<${config.to}>`);
    await expect(354, "DATA");
    await expect(250, message);
    socket.end("QUIT\r\n");
  } finally {
    clearTimeout(deadline);
    lines.close();
    socket.destroy();
  }
}
