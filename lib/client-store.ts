import type { CheckResult, Prescribed } from "@/lib/rules";

export type SavedCheck = {
  id: string;
  createdAt: string;
  labelText: string;
  hasPanel: boolean;
  prescribed: Prescribed;
  result: CheckResult;
};

export type SkinProfile = {
  feel: string[];
  goals: string[];
  flags: string[];
};

export type CheckDraft = {
  text: string;
  hasPanel: boolean;
  confirmed: boolean;
  prescribed: Prescribed | null;
};

const CHECKS_KEY = "ss_checks_v1";
const PROFILE_KEY = "ss_profile_v1";
const DRAFT_KEY = "ss_draft_v1";
const HISTORY_OPT_IN_KEY = "ss_history_opt_in_v1";

const EMPTY_CHECKS: SavedCheck[] = [];
const EMPTY_PROFILE: SkinProfile = { feel: [], goals: [], flags: [] };
export const EMPTY_DRAFT: CheckDraft = { text: "", hasPanel: true, confirmed: false, prescribed: null };
let checksCache: SavedCheck[] = [];
let checksLoaded = false;
let profileCache: SkinProfile = EMPTY_PROFILE;
let profileLoaded = false;
let draftCache: CheckDraft = EMPTY_DRAFT;
let draftLoaded = false;
let historyOptInCache = false;
let historyOptInLoaded = false;

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("ss-store"));
  } catch {
    return;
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
    draftCache = loadDraft();
    draftLoaded = true;
    historyOptInCache = loadHistoryOptIn();
    historyOptInLoaded = true;
    onChange();
  }
  window.addEventListener("ss-store", handleChange);
  window.addEventListener("storage", handleChange);
  return () => {
    window.removeEventListener("ss-store", handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

export function getServerChecks(): SavedCheck[] { return EMPTY_CHECKS; }
export function getChecksSnapshot(): SavedCheck[] {
  if (typeof window === "undefined") return checksCache;
  if (!checksLoaded) { checksCache = loadChecks(); checksLoaded = true; }
  return checksCache;
}

export function getServerProfile(): SkinProfile { return EMPTY_PROFILE; }
export function getProfileSnapshot(): SkinProfile {
  if (typeof window === "undefined") return profileCache;
  if (!profileLoaded) { profileCache = loadProfile(); profileLoaded = true; }
  return profileCache;
}

export function getServerSelectedCheck(): string | null { return null; }
export function getSelectedCheckSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("check");
}

export function saveCheck(entry: Omit<SavedCheck, "id" | "createdAt">): SavedCheck[] {
  const saved: SavedCheck = {
    ...entry,
    id: typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [saved, ...loadChecks()].slice(0, 50);
  checksCache = next; checksLoaded = true; write(CHECKS_KEY, next); return next;
}

export function removeCheck(id: string): SavedCheck[] {
  const next = loadChecks().filter((item) => item.id !== id);
  checksCache = next; checksLoaded = true; write(CHECKS_KEY, next); return next;
}

export function clearChecks(): void { checksCache = []; checksLoaded = true; write(CHECKS_KEY, []); }

export function clearAllLocalData(): void {
  checksCache = []; checksLoaded = true;
  profileCache = EMPTY_PROFILE; profileLoaded = true;
  draftCache = EMPTY_DRAFT; draftLoaded = true;
  historyOptInCache = false; historyOptInLoaded = true;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CHECKS_KEY);
    window.localStorage.removeItem(PROFILE_KEY);
    window.localStorage.removeItem(DRAFT_KEY);
    window.localStorage.removeItem(HISTORY_OPT_IN_KEY);
    window.sessionStorage.removeItem("ss_text");
    window.sessionStorage.removeItem("ss_panel");
    window.sessionStorage.removeItem("ss_presc");
    window.dispatchEvent(new Event("ss-store"));
  } catch { return; }
}

export function loadProfile(): SkinProfile {
  const profile = read<SkinProfile>(PROFILE_KEY, { feel: [], goals: [], flags: [] });
  return {
    feel: Array.isArray(profile.feel) ? profile.feel : [],
    goals: Array.isArray(profile.goals) ? profile.goals : [],
    flags: Array.isArray(profile.flags) ? profile.flags : [],
  };
}
export function saveProfile(profile: SkinProfile): void { profileCache = profile; profileLoaded = true; write(PROFILE_KEY, profile); }

export function loadDraft(): CheckDraft {
  const draft = read<CheckDraft>(DRAFT_KEY, EMPTY_DRAFT);
  const prescribed = draft.prescribed === "yes" || draft.prescribed === "no" || draft.prescribed === "not_sure" ? draft.prescribed : null;
  return {
    text: typeof draft.text === "string" ? draft.text : "",
    hasPanel: typeof draft.hasPanel === "boolean" ? draft.hasPanel : true,
    confirmed: typeof draft.confirmed === "boolean" ? draft.confirmed : false,
    prescribed,
  };
}
export function getDraftSnapshot(): CheckDraft {
  if (typeof window === "undefined") return draftCache;
  if (!draftLoaded) { draftCache = loadDraft(); draftLoaded = true; }
  return draftCache;
}
export function getServerDraft(): CheckDraft { return EMPTY_DRAFT; }
export function saveDraft(patch: Partial<CheckDraft>): CheckDraft {
  const next = { ...loadDraft(), ...patch };
  draftCache = next; draftLoaded = true; write(DRAFT_KEY, next); return next;
}
export function clearDraft(): void {
  draftCache = EMPTY_DRAFT; draftLoaded = true;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DRAFT_KEY);
    window.sessionStorage.removeItem("ss_text");
    window.sessionStorage.removeItem("ss_panel");
    window.sessionStorage.removeItem("ss_presc");
    window.dispatchEvent(new Event("ss-store"));
  } catch { return; }
}

export function loadHistoryOptIn(): boolean { return read<boolean>(HISTORY_OPT_IN_KEY, false) === true; }
export function getHistoryOptInSnapshot(): boolean {
  if (typeof window === "undefined") return historyOptInCache;
  if (!historyOptInLoaded) { historyOptInCache = loadHistoryOptIn(); historyOptInLoaded = true; }
  return historyOptInCache;
}
export function getServerHistoryOptIn(): boolean { return false; }
export function setHistoryOptIn(value: boolean): void { historyOptInCache = value; historyOptInLoaded = true; write(HISTORY_OPT_IN_KEY, value); }
