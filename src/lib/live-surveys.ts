import { fetchProviderSurveys, type LiveSurvey, type ProviderDef } from "./providers";

/**
 * Short-lived per-user cache for live router surveys.
 * CPX recommends refreshing ~120s and keeping user-bound hrefs scoped to userId.
 */

const TTL_MS = 110 * 1000;
const REFRESH_COOLDOWN_MS = 30 * 1000;
const MAX_ENTRIES = 500;

type Entry = {
  surveys: LiveSurvey[];
  fetchedAt: number;
  expiresAt: number;
};

const cache = new Map<string, Entry>();

function key(providerKey: string, userId: number) {
  return `${providerKey}:${userId}`;
}

function touch(k: string, entry: Entry) {
  if (cache.size >= MAX_ENTRIES) {
    const now = Date.now();
    for (const [entryKey, v] of cache) {
      if (v.expiresAt <= now) cache.delete(entryKey);
    }
    while (cache.size >= MAX_ENTRIES) {
      const oldest = [...cache.entries()].sort((a, b) => a[1].expiresAt - b[1].expiresAt)[0];
      if (!oldest) break;
      cache.delete(oldest[0]);
    }
  }
  cache.set(k, entry);
}

export async function getLiveSurveys(
  provider: ProviderDef,
  vars: { userId: number; ip: string; userAgent: string },
  opts?: { forceRefresh?: boolean },
): Promise<{
  surveys: LiveSurvey[];
  cachedAt: number;
  canRefreshAt: number;
  error?: string;
}> {
  const k = key(provider.key, vars.userId);
  const now = Date.now();
  const hit = cache.get(k);

  if (hit) {
    const refreshBlocked = opts?.forceRefresh && now - hit.fetchedAt < REFRESH_COOLDOWN_MS;
    if ((!opts?.forceRefresh && hit.expiresAt > now) || refreshBlocked) {
      return {
        surveys: hit.surveys,
        cachedAt: hit.fetchedAt,
        canRefreshAt: hit.fetchedAt + REFRESH_COOLDOWN_MS,
      };
    }
  }

  try {
    const surveys = await fetchProviderSurveys(provider, vars);
    const fetchedAt = Date.now();
    touch(k, { surveys, fetchedAt, expiresAt: fetchedAt + TTL_MS });
    return {
      surveys,
      cachedAt: fetchedAt,
      canRefreshAt: fetchedAt + REFRESH_COOLDOWN_MS,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "unknown error";
    const fallbackAt = hit?.fetchedAt ?? now;
    return {
      surveys: hit?.surveys ?? [],
      cachedAt: fallbackAt,
      canRefreshAt: fallbackAt + REFRESH_COOLDOWN_MS,
      error: message,
    };
  }
}

export async function findLiveSurvey(
  provider: ProviderDef,
  vars: { userId: number; ip: string; userAgent: string; externalId: string },
): Promise<LiveSurvey | null> {
  let { surveys } = await getLiveSurveys(provider, vars);
  let found = surveys.find((s) => s.externalId === vars.externalId) ?? null;
  if (!found && cache.get(key(provider.key, vars.userId))) {
    cache.delete(key(provider.key, vars.userId));
    ({ surveys } = await getLiveSurveys(provider, vars));
    found = surveys.find((s) => s.externalId === vars.externalId) ?? null;
  }
  return found;
}
