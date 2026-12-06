import type { CheckInput, PrescriptionAnswer } from "@/lib/check-contract";

const DRAFT_KEY = "ss_check_flow_v2";
const LEGACY_KEYS = ["ss_text", "ss_panel", "ss_presc"] as const;
const CHECK_DRAFT_EVENT = "ss-check-draft";
let inMemoryDraft: CheckDraft | null = null;

export type CheckDraft = {
  text: string;
  rawOcr: string;
  hasPanel: boolean;
  confirmed: boolean;
  consent: boolean;
  sampleLabel: string | null;
  prescribed: PrescriptionAnswer | null;
};

export const EMPTY_CHECK_DRAFT: CheckDraft = {
  text: "",
  rawOcr: "",
  hasPanel: true,
  confirmed: false,
  consent: false,
  sampleLabel: null,
  prescribed: null,
};
const EMPTY_DRAFT_SNAPSHOT = JSON.stringify(EMPTY_CHECK_DRAFT);

export function readCheckDraft(): CheckDraft {
  if (typeof window === "undefined") return { ...EMPTY_CHECK_DRAFT };
  if (inMemoryDraft) return { ...inMemoryDraft };
  try {
    const saved = window.sessionStorage.getItem(DRAFT_KEY);
    if (saved) {
      const value = JSON.parse(saved) as Partial<CheckDraft> | null;
      if (!value || typeof value !== "object" || Array.isArray(value)) return { ...EMPTY_CHECK_DRAFT };
      return {
        text: typeof value.text === "string" ? value.text : "",
        rawOcr: typeof value.rawOcr === "string" ? value.rawOcr : "",
        hasPanel: typeof value.hasPanel === "boolean" ? value.hasPanel : true,
        confirmed: value.confirmed === true,
        consent: value.consent === true,
        sampleLabel: typeof value.sampleLabel === "string" ? value.sampleLabel : null,
        prescribed: value.prescribed === "yes" || value.prescribed === "no" || value.prescribed === "not_sure"
          ? value.prescribed : null,
      };
    }

    // Restore drafts created by the newer frontend on main, with fresh review and consent.
    const legacyDraft = window.localStorage.getItem("ss_draft_v1");
    if (legacyDraft) {
      const value = JSON.parse(legacyDraft) as Partial<CheckDraft> | null;
      if (value && typeof value === "object" && !Array.isArray(value)) {
        const migrated: CheckDraft = {
          ...EMPTY_CHECK_DRAFT,
          text: typeof value.text === "string" ? value.text.slice(0, 8000) : "",
          hasPanel: typeof value.hasPanel === "boolean" ? value.hasPanel : true,
          prescribed: value.prescribed === "yes" || value.prescribed === "no" || value.prescribed === "not_sure" ? value.prescribed : null,
        };
        window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(migrated));
        window.localStorage.removeItem("ss_draft_v1");
        return migrated;
      }
    }

    // Preserve old in-progress text, but require fresh confirmation and privacy acknowledgement.
    const oldText = window.sessionStorage.getItem("ss_text");
    if (oldText !== null) {
      return {
        ...EMPTY_CHECK_DRAFT,
        text: oldText,
        hasPanel: window.sessionStorage.getItem("ss_panel") !== "false",
      };
    }
  } catch {
    return { ...EMPTY_CHECK_DRAFT };
  }
  return { ...EMPTY_CHECK_DRAFT };
}

export function writeCheckDraft(draft: CheckDraft): void {
  if (typeof window === "undefined") return;
  inMemoryDraft = { ...draft };
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    window.localStorage.removeItem("ss_draft_v1");
  } catch {
    // The flow remains usable if browser storage is unavailable.
  }
  window.dispatchEvent(new Event(CHECK_DRAFT_EVENT));
}

export function clearCheckDraft(): void {
  if (typeof window === "undefined") return;
  inMemoryDraft = { ...EMPTY_CHECK_DRAFT };
  try {
    window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(EMPTY_CHECK_DRAFT));
    LEGACY_KEYS.forEach((key) => window.sessionStorage.removeItem(key));
    window.localStorage.removeItem("ss_draft_v1");
  } catch {
    // Keep the in-memory draft reset even if this browser blocks storage access.
  }
  window.dispatchEvent(new Event(CHECK_DRAFT_EVENT));
}

export function subscribeCheckDraft(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(CHECK_DRAFT_EVENT, onChange);
  return () => window.removeEventListener(CHECK_DRAFT_EVENT, onChange);
}

export function getCheckDraftSnapshot(): string {
  return JSON.stringify(readCheckDraft());
}

export function getServerCheckDraftSnapshot(): string {
  return EMPTY_DRAFT_SNAPSHOT;
}

export function hasReadyCheck(draft: CheckDraft): draft is CheckDraft & { prescribed: PrescriptionAnswer } {
  return draft.confirmed && draft.consent && draft.prescribed !== null
    && (!draft.hasPanel || draft.text.trim().length > 0);
}

export function toCheckInput(draft: CheckDraft & { prescribed: PrescriptionAnswer }): CheckInput {
  return {
    // Do not send stale or OCR-derived text when the user says the ingredient panel is unreadable.
    confirmed_text: draft.hasPanel ? draft.text : "",
    has_panel: draft.hasPanel,
    prescribed: draft.prescribed,
  };
}
