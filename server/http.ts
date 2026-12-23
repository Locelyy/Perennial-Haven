// Helpers shared by every Netlify Function.

/** Trimmed environment variable; undefined when unset or blank. */
export function readEnv(name: string): string | undefined {
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  return env?.[name]?.trim() || undefined;
}

/** JSON response that is never cached. */
export function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

/** Request body as JSON; undefined when it isn't valid JSON. */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}

/** New id such as R-MJ5Z3K1A-1X9QF2: time-ordered, with a random part so it can't be guessed. */
export function createId(prefix: string, now = Date.now()): string {
  const random = crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase();
  return `${prefix}-${now.toString(36).toUpperCase()}-${random}`;
}
