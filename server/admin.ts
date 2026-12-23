// Studio admin access: one password, set as STUDIO_ADMIN_PASSWORD. The admin page sends it URI-encoded
// (headers only carry Latin-1) as `Authorization: Bearer <password>`.
import { readEnv } from './http';

/** Shorter passwords are refused: the admin endpoint is public, so the password is all that guards it. */
export const ADMIN_PASSWORD_MIN_LENGTH = 12;

export type AdminCheck = 'ok' | 'denied' | 'not_configured';

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

/** Compare two secrets in constant time (hashing first makes the lengths equal). */
async function sameSecret(given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([sha256(given), sha256(expected)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

/** Whether the request carries the admin password. */
export async function checkAdmin(request: Request): Promise<AdminCheck> {
  const expected = readEnv('STUDIO_ADMIN_PASSWORD');
  if (!expected || expected.length < ADMIN_PASSWORD_MIN_LENGTH) {
    return 'not_configured';
  }
  const encoded = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
  let given = '';
  try {
    given = decodeURIComponent(encoded);
  } catch {
    return 'denied';
  }
  return given && (await sameSecret(given, expected)) ? 'ok' : 'denied';
}
