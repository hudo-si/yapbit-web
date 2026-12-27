import "server-only";

const address = process.env.SITE_URL?.trim();
const url = address ? new URL(address) : undefined;
if (url && (url.protocol !== "https:" || url.username || url.password || url.href !== url.origin + "/")) {
  throw new Error("SITE_URL must be the public HTTPS origin.");
}

export const site = process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production" ? undefined : url;
