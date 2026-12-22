import type {
  AdminUserRecord,
  CustomUser,
  StudentEnrollment,
  SubmissionRecord,
} from './customAuth';

const CACHE_TTL_MS = 60_000;
const USER_STORAGE_KEY = 'einsteinium_cached_user_v1';

type CacheEntry<T> = {
  value: T;
  ts: number;
};

const mem = new Map<string, CacheEntry<unknown>>();

export function getPortalCache<T>(key: string): T | null {
  const entry = mem.get(key) as CacheEntry<T> | undefined;
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    mem.delete(key);
    return null;
  }
  return entry.value;
}

export function setPortalCache<T>(key: string, value: T): void {
  mem.set(key, { value, ts: Date.now() });
}

export function invalidatePortalCache(prefix?: string): void {
  if (!prefix) {
    mem.clear();
    return;
  }
  for (const key of mem.keys()) {
    if (key.startsWith(prefix)) {
      mem.delete(key);
    }
  }
}

export function getCachedUser(): CustomUser | null {
  try {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomUser;
    return parsed && typeof parsed.id === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: CustomUser | null): void {
  try {
    if (!user) {
      sessionStorage.removeItem(USER_STORAGE_KEY);
      return;
    }
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export type CachedCourseCatalog = Array<{
  id: string;
  slug: string;
  title: string;
  level: string | null;
  duration: string | null;
  tagline?: string | null;
  overview: string | null;
  prerequisites?: string | null;
}>;

export type CachedOverviewSummary = {
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    level: string | null;
    duration: string | null;
    moduleCount: number;
    topicCount: number;
  }>;
  totalModules: number;
  totalTopics: number;
  users: AdminUserRecord[];
  submissions: SubmissionRecord[];
};

export type CachedEnrollments = StudentEnrollment[];
