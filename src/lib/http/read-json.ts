export const MAX_JSON_BODY_BYTES = 256 * 1024;

export type ReadJsonResult =
  | { readonly ok: true; readonly data: unknown }
  | { readonly ok: false; readonly status: 400 | 413; readonly message: string };

const INVALID_JSON_MESSAGE = "بدنهٔ درخواست باید JSON معتبر باشد.";
const TOO_LARGE_MESSAGE = "حجم بدنهٔ درخواست بیش از حد مجاز است.";

export async function readJsonWithLimit(
  request: Request,
  maxBytes: number = MAX_JSON_BODY_BYTES
): Promise<ReadJsonResult> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const declared = Number(contentLength);
    if (Number.isFinite(declared) && declared > maxBytes) {
      return { ok: false, status: 413, message: TOO_LARGE_MESSAGE };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, message: INVALID_JSON_MESSAGE };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413, message: TOO_LARGE_MESSAGE };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder().decode(bytes);
    return { ok: true, data: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, status: 400, message: INVALID_JSON_MESSAGE };
  }
}
