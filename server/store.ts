// Reviews and contact messages, kept in Netlify Blobs. Each kind is one JSON list, newest first.
// Netlify provides the Blobs environment to deployed functions; `npm run dev` and the API tests
// run a local Blobs server instead (see vite.config.ts and e2e/feedback-api.spec.ts).
import { getStore } from '@netlify/blobs';

export type ListName = 'reviews' | 'messages';

export const STORE_NAME = 'perennialhaven-feedback';
/** Conditional writes that lose a race are retried this many times before giving up. */
const MAX_ATTEMPTS = 6;

/** Thrown when storage is unreachable or not configured; the functions answer 503. */
export class StoreUnavailableError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'StoreUnavailableError';
  }
}

function openStore() {
  try {
    // Strong consistency: a review shows up, and a deleted one disappears, on the very next read.
    return getStore({ name: STORE_NAME, consistency: 'strong' });
  } catch (error) {
    throw new StoreUnavailableError('Netlify Blobs is not configured', { cause: error });
  }
}

async function readWithEtag<T>(name: ListName): Promise<{ items: T[]; etag: string | null }> {
  let entry: { data: unknown; etag?: string } | null;
  try {
    entry = await openStore().getWithMetadata(name, { type: 'json' });
  } catch (error) {
    if (error instanceof StoreUnavailableError) {
      throw error;
    }
    throw new StoreUnavailableError(`Reading ${name} failed`, { cause: error });
  }
  if (!entry) {
    return { items: [], etag: null };
  }
  return { items: Array.isArray(entry.data) ? (entry.data as T[]) : [], etag: entry.etag ?? null };
}

/** Every item in the list, newest first. */
export async function readList<T>(name: ListName): Promise<T[]> {
  return (await readWithEtag<T>(name)).items;
}

const writeQueues = new Map<ListName, Promise<unknown>>();

/** Run a write after this process's earlier writes to the same list have finished. */
function inTurn<T>(name: ListName, write: () => Promise<T>): Promise<T> {
  const run = (writeQueues.get(name) ?? Promise.resolve()).then(write, write);
  writeQueues.set(name, run.catch(() => undefined));
  return run;
}

/**
 * Change a list without losing a concurrent change: the write only lands if nobody wrote in between,
 * otherwise it reads again and retries. `change` returns the new list, or null to leave it as it is.
 * Resolves with the list as written, or null when `change` made no change.
 *
 * Netlify applies conditional writes atomically, which is what protects concurrent function instances.
 * The local Blobs server used by `npm run dev` and the tests checks and writes in separate steps, so
 * writes from one process also wait their turn.
 */
export function updateList<T>(name: ListName, change: (items: T[]) => T[] | null): Promise<T[] | null> {
  return inTurn(name, () => writeList(name, change));
}

async function writeList<T>(name: ListName, change: (items: T[]) => T[] | null): Promise<T[] | null> {
  const store = openStore();
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const { items, etag } = await readWithEtag<T>(name);
    const next = change(items);
    if (next === null) {
      return null;
    }
    let written: boolean;
    try {
      const result = etag
        ? await store.setJSON(name, next, { onlyIfMatch: etag })
        : await store.setJSON(name, next, { onlyIfNew: true });
      written = result.modified;
    } catch (error) {
      throw new StoreUnavailableError(`Writing ${name} failed`, { cause: error });
    }
    if (written) {
      return next;
    }
  }
  throw new StoreUnavailableError(`Writing ${name} kept conflicting with other writes`);
}
