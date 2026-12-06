import type { MatchResult, PrescriptionAnswer } from "@/lib/check-contract";
import type { CheckResult, Prescribed } from "@/lib/rules";
import { clearCheckDraft } from "@/lib/check-session";

export type SavedResult = CheckResult | MatchResult;

export type SavedCheck = {
  id: string;
  createdAt: string;
  labelText: string;
  hasPanel: boolean;
  prescribed: Prescribed | PrescriptionAnswer;
  result: SavedResult;
  resultMode?: "server" | "offline-sample";
};

export type SkinProfile = {
  feel: string[];
  goals: string[];
  flags: string[];
};

const CHECKS_KEY = "ss_checks_v1";
const PROFILE_KEY = "ss_profile_v1";

const EMPTY_CHECKS: SavedCheck[] = [];
const EMPTY_PROFILE: SkinProfile = { feel: [], goals: [], flags: [] };
let checksCache: SavedCheck[] = [];
let checksLoaded = false;
let profileCache: SkinProfile = EMPTY_PROFILE;
let profileLoaded = false;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("ss-store"));
    return true;
  } catch {
    return false;
  }
}

export function loadChecks(): SavedCheck[] {
  const list = read<SavedCheck[]>(CHECKS_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function subscribeStore(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  function handleChange() {
    checksCache = loadChecks();
    checksLoaded = true;
    profileCache = loadProfile();
    profileLoaded = true;
    onChange();
  }
  window.addEventListener("ss-store", handleChange);
  window.addEventListener("storage", handleChange);
  return () => {
    window.removeEventListener("ss-store", handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

export function getServerChecks(): SavedCheck[] {
  return EMPTY_CHECKS;
}

export function getChecksSnapshot(): SavedCheck[] {
  if (typeof window === "undefined") return checksCache;
  if (!checksLoaded) {
    checksCache = loadChecks();
    checksLoaded = true;
  }
  return checksCache;
}

export function getServerProfile(): SkinProfile {
  return EMPTY_PROFILE;
}

export function getProfileSnapshot(): SkinProfile {
  if (typeof window === "undefined") return profileCache;
  if (!profileLoaded) {
    profileCache = loadProfile();
    profileLoaded = true;
  }
  return profileCache;
}

export function getServerSelectedCheck(): string | null {
  return null;
}

export function getSelectedCheckSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("check");
}

export function saveCheck(entry: Omit<SavedCheck, "id" | "createdAt">): { list: SavedCheck[]; id: string; persisted: boolean } {
  const saved: SavedCheck = {
    ...entry,
    id: typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [saved, ...loadChecks()].slice(0, 50);
  checksCache = next;
  checksLoaded = true;
  const persisted = write(CHECKS_KEY, next);
  return { list: next, id: saved.id, persisted };
}

export function removeCheck(id: string): SavedCheck[] {
  const next = loadChecks().filter((item) => item.id !== id);
  checksCache = next;
  checksLoaded = true;
  write(CHECKS_KEY, next);
  return next;
}

export function clearChecks(): void {
  checksCache = [];
  checksLoaded = true;
  write(CHECKS_KEY, []);
}

export function clearAllData(): void {
  clearChecks();
  saveProfile(EMPTY_PROFILE);
  clearCheckDraft();
  try {
    window.localStorage.removeItem("ss_draft_v1");
    window.localStorage.removeItem("ss_history_opt_in_v1");
  } catch {
    // Browser storage may be disabled; the in-memory state has still been cleared.
  }
}

export function loadProfile(): SkinProfile {
  const stored = read<SkinProfile | null>(PROFILE_KEY, null);
  const profile = stored && typeof stored === "object" ? stored : EMPTY_PROFILE;
  return {
    feel: Array.isArray(profile.feel) ? profile.feel : [],
    goals: Array.isArray(profile.goals) ? profile.goals : [],
    flags: Array.isArray(profile.flags) ? profile.flags : [],
  };
}

export function saveProfile(profile: SkinProfile): void {
  profileCache = profile;
  profileLoaded = true;
  write(PROFILE_KEY, profile);
}
