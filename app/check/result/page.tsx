"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, History, Megaphone, RotateCcw, ShieldCheck } from "lucide-react";
import {
  clearDraft,
  getDraftSnapshot,
  getHistoryOptInSnapshot,
  getServerDraft,
  getServerHistoryOptIn,
  saveCheck,
  setHistoryOptIn,
  subscribeStore,
} from "@/lib/client-store";
import { SAMPLES } from "@/lib/samples";
import { TopBar } from "@/components/TopBar";
import { StepProgress } from "@/components/StepProgress";
import { TierChip } from "@/components/TierChip";
import { FlagCard } from "@/components/FlagCard";
import { simpleCheck, TIER_REASONS, topClass, type Prescribed } from "@/lib/rules";

const BANNER_TONE = {
  RED: "border-danger-500 bg-danger-50",
  AMBER: "border-warn-500 bg-warn-50",
  GREEN: "border-safe-500 bg-safe-50",
} as const;

const NEXT_ACTIONS = [
  "Compare flagged names with the physical package.",
  "Ask a pharmacist about safer alternatives.",
  "Stop use and seek advice if irritation appears.",
];

function readPrescribed(value: Prescribed | null): Prescribed | null {
  return value === "yes" || value === "no" || value === "not_sure" ? value : null;
}

export default function ResultStep() {
  const router = useRouter();
  const draft = useSyncExternalStore(subscribeStore, getDraftSnapshot, getServerDraft);
  const historyOptIn = useSyncExternalStore(subscribeStore, getHistoryOptInSnapshot, getServerHistoryOptIn);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState("");
  const savedRef = useRef(false);
  const presc = readPrescribed(draft.prescribed);

  useEffect(() => {
    if (!draft.confirmed) { router.replace("/check"); return; }
    if (!presc) { router.replace("/check/prescribed"); }
  }, [draft.confirmed, presc, router]);

  const res = useMemo(() => {
    if (!draft.confirmed || !presc) return null;
    return simpleCheck(draft.text, draft.hasPanel, presc);
  }, [draft.confirmed, draft.hasPanel, draft.text, presc]);

  const isBuiltInExample = useMemo(() => {
    const normalized = draft.text.replace(/\s+/g, " ").trim().toLowerCase();
    return SAMPLES.some((s) => s.hasPanel === draft.hasPanel && s.text.replace(/\s+/g, " ").trim().toLowerCase() === normalized);
  }, [draft.hasPanel, draft.text]);

  useEffect(() => {
    if (!res || !presc || !historyOptIn || savedRef.current) return;
    savedRef.current = true;
    const next = saveCheck({ labelText: draft.text, hasPanel: draft.hasPanel, prescribed: presc, result: res });
    setSavedId(next[0]?.id ?? null);
    setSaveNotice("Saved on this device.");
  }, [draft.hasPanel, draft.text, historyOptIn, presc, res]);

  function toggleHistoryOptIn(value: boolean) {
    setHistoryOptIn(value);
    if (!value) { setSaveNotice("Local history is off. This review will not be saved."); return; }
    if (res && presc && !savedRef.current) {
      savedRef.current = true;
      const next = saveCheck({ labelText: draft.text, hasPanel: draft.hasPanel, prescribed: presc, result: res });
      setSavedId(next[0]?.id ?? null);
      setSaveNotice("Saved on this device.");
    } else if (savedRef.current) {
      setSaveNotice("Saved on this device.");
    }
  }

  function downloadPdf() {
    window.print();
  }

  function startOver() {
    clearDraft();
    router.push("/check");
  }

  if (!res || !presc) return <><TopBar back /><main className="p-5 text-sm text-ink-mute">Loading…</main></>;

  return (
    <div>
      <TopBar back />
      <main className="px-5 pt-5 pb-8 md:px-0 md:grid md:grid-cols-[minmax(0,1fr)_280px] md:gap-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="eyebrow text-brand-600">Step 3 of 3 · result</div>
            <StepProgress step={3} />
          </div>

          <div className={`mt-4 rounded-xl2 border-l-4 p-4 md:p-5 ${BANNER_TONE[topClass(res.top)]}`}>
            <TierChip tier={res.top} />
            <p className="mt-2 text-xs text-ink-soft">{TIER_REASONS[res.top]}</p>
          </div>

          <div className="mt-3 rounded-lg border border-surface-edge bg-surface-dim px-3 py-2 text-[11px] leading-relaxed text-ink-mute">
            <strong className="text-ink-soft">Local rule check.</strong> This result was generated on this device from the confirmed text you entered. No photo, raw OCR text, or label data was sent to a server.
            {isBuiltInExample ? " Built-in example: shown as a local preview only." : ""}
          </div>

          {res.claims.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <Megaphone className="h-3.5 w-3.5 text-warn-700" />
              {res.claims.map((claim) => <span key={claim} className="claim-badge">{claim}</span>)}
            </div>
          )}

          {presc === "yes" && (
            <div className="mt-3 rounded-lg border-l-4 border-warn-500 bg-warn-50 px-3 py-2 text-xs text-warn-700">
              <strong>Prescribed medicine:</strong> never stop or swap a prescribed treatment without advice from your prescriber or pharmacist.
            </div>
          )}

          <div className="section-label eyebrow mt-5">Flagged findings</div>
          <div className="mt-3 space-y-3">
            {res.flags.map((f, i) => <FlagCard key={i} flag={f} />)}
          </div>

          <div className="card mt-4 p-4">
            <div className="eyebrow text-brand-600">Save & export</div>
            <label className="mt-3 flex items-start gap-2 text-sm">
              <input type="checkbox" checked={historyOptIn} onChange={(e) => toggleHistoryOptIn(e.target.checked)} className="mt-1" />
              <span>
                <span className="block font-medium">Save this review on this device (optional)</span>
                <span className="block text-xs text-ink-mute">Stored locally in your browser. You can delete all saved data from History.</span>
              </span>
            </label>
            {saveNotice ? <p className="mt-2 text-xs text-ink-mute">{saveNotice}</p> : null}
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <button type="button" onClick={downloadPdf} className="btn-outline inline-flex items-center justify-center gap-2"><Download className="h-3.5 w-3.5" /> Download PDF</button>
              {savedId ? <Link href={`/history?check=${savedId}`} className="btn-ghost inline-flex items-center justify-center gap-2"><History className="h-3.5 w-3.5" /> View saved record</Link> : null}
            </div>
          </div>

          <p className="mt-4 text-xs text-ink-mute">
            SafeSkin only reads label text. It cannot detect undeclared ingredients, measure amounts, diagnose, or give medical advice. Real-label OCR accuracy is not clinically validated.
          </p>
        </div>

        <aside className="mt-5 md:sticky md:top-20 md:mt-0 md:self-start">
          <div className="card p-4">
            <div className="eyebrow text-brand-600">Next actions</div>
            <h3 className="display mt-2 text-lg font-semibold">What to do now.</h3>
            <ul className="mt-3 space-y-2">
              {NEXT_ACTIONS.map((action) => (
                <li key={action} className="flex gap-2 text-xs leading-snug text-ink-soft">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" />
                  {action}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-2">
              <button type="button" onClick={startOver} className="btn-primary flex items-center justify-center gap-2"><RotateCcw className="h-3.5 w-3.5" /> Check another</button>
              <button type="button" onClick={() => router.push("/")} className="btn-outline">Home</button>
              <Link href="/history" className="btn-ghost flex items-center justify-center gap-2"><History className="h-3.5 w-3.5" /> All checks</Link>
            </div>
            <div className="mt-4 border-t border-surface-edge pt-3 text-[11px] text-ink-mute flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-safe-600" />
              <span>Privacy: only the confirmed label text you typed was used for this local check. Photos are not uploaded.</span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
