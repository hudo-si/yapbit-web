import "server-only";

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  // Next can use an internal hostname for request.url behind a proxy.
  const protocol = new URL(request.url).protocol;
  return !origin || origin === `${protocol}//${request.headers.get("host")}`;
}

export function contentType(request: Request) {
  return request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
}

export async function readBody(request: Request | Response, limit: number) {
  if (Number(request.headers.get("content-length")) > limit) return null;
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();

  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readJson(request: Request, limit: number) {
  try {
    const body = await readBody(request, limit);
    if (body === null) return { status: 413 } as const;
    const data: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
    return { status: 200, data } as const;
  } catch {
    return { status: 400 } as const;
  }
}
