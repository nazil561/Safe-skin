"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft, Clock3, FileText, History, Trash2 } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { TierChip } from "@/components/TierChip";
import type { MatchResult } from "@/lib/check-contract";
import type { SavedCheck } from "@/lib/client-store";
import {
  clearAllData,
  getChecksSnapshot,
  getSelectedCheckSnapshot,
  getServerChecks,
  getServerSelectedCheck,
  removeCheck,
  subscribeStore,
} from "@/lib/client-store";
import { clearCheckDraft } from "@/lib/check-session";

function isCurrentResult(result: SavedCheck["result"]): result is MatchResult {
  return "top_category" in result;
}

function getTopTier(result: SavedCheck["result"]) {
  return isCurrentResult(result) ? result.top_category : result.top;
}

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

export default function HistoryPage() {
  const checks = useSyncExternalStore(subscribeStore, getChecksSnapshot, getServerChecks);
  const fromUrl = useSyncExternalStore(subscribeStore, getSelectedCheckSnapshot, getServerSelectedCheck);
  const [manualId, setManualId] = useState<string | null | undefined>(undefined);
  const selectedId = manualId === undefined ? fromUrl : manualId;

  useEffect(() => {
    window.dispatchEvent(new Event("ss-store"));
  }, []);

  const selected = checks.find((item) => item.id === selectedId) ?? null;

  return (
    <>
      <TopBar back />
      <main className="px-5 pb-8 pt-5 md:px-0">
        <div className="relative overflow-hidden rounded-xl2 border border-surface-edge bg-surface p-5 md:p-6">
          <div className="ambient-orb -right-8 -top-10 h-36 w-36 bg-brand-200" />
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="eyebrow text-brand-600">Saved reviews</div>
              <h1 className="display mt-2 text-3xl font-semibold md:text-4xl">Your check history.</h1>
              <p className="mt-2 max-w-lg text-sm text-ink-soft">
                Reviews are saved only when you choose “Save to this device” on the result screen.
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex items-end gap-2">
                <span className="mini-stat-value text-4xl">{checks.length}</span>
                <span className="pb-1 text-xs text-ink-mute">saved</span>
              </div>
              <button
                onClick={() => {
                  if (window.confirm("Delete saved reviews, the skin profile, and this tab’s in-progress check from this device? This cannot be undone.")) {
                    clearAllData();
                    setManualId(null);
                  }
                }}
                className="btn-outline text-xs text-danger-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete all local data
              </button>
            </div>
          </div>
        </div>

        {checks.length === 0 ? (
          <section className="demo-panel mt-5 flex flex-col items-center py-10 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <History className="h-5 w-5" />
            </div>
            <h2 className="display mt-4 text-xl font-semibold">No saved checks yet.</h2>
            <p className="mt-1 max-w-xs text-sm text-ink-mute">
              Save a completed review from its result screen to keep it on this device.
            </p>
            <Link href="/check" onClick={clearCheckDraft} className="btn-primary mt-5">Start a check</Link>
          </section>
        ) : (
          <>
            {selected ? (
              <section className="card mt-5 p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="eyebrow text-brand-600">Selected record</div>
                    <div className="mt-2"><TierChip tier={getTopTier(selected.result)} /></div>
                  </div>
                  <button onClick={() => setManualId(null)} className="btn-ghost flex items-center gap-1.5">
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to list
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-ink-mute">
                  <span>{formatDate(selected.createdAt)}</span>
                  <span>{selected.prescribed === "yes" ? "Prescribed" : selected.prescribed === "no" ? "Not prescribed" : "Prescription status unsure"}</span>
                  <span>{selected.hasPanel ? "Panel readable" : "Panel missing"}</span>
                  <span>{selected.result.flags.length} findings</span>
                </div>
                <div className="mt-4 rounded-xl border border-surface-edge bg-surface-dim p-3 text-sm leading-relaxed">
                  {selected.labelText || "No label text was entered."}
                </div>
                {isCurrentResult(selected.result) ? (
                  <>
                    <p className="mt-3 text-xs text-ink-mute">Current rules · v{selected.result.rules_version} · {selected.resultMode === "offline-sample" ? "offline sample" : "server matched"}</p>
                    <div className="mt-3 space-y-2">
                      {selected.result.flags.map((flag, i) => (
                        <div key={`${flag.rule_id}-${i}`} className="rounded-lg border border-surface-edge px-3 py-2 text-sm">
                          <strong>{flag.name}</strong>
                          <div className="mt-1 text-xs text-ink-soft">{flag.text}</div>
                          <div className="mt-1 text-[11px] text-ink-mute">{flag.rule_id} · {flag.match_type} · source status: {flag.source_status}</div>
                          {flag.needs_review ? <div className="mt-1 text-xs font-semibold text-warn-700">Possible match — check the label.</div> : null}
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="mt-4 rounded-lg border border-warn-100 bg-warn-50 p-3 text-xs text-warn-700">
                    This is a saved result from the older browser matcher. Re-run the label with the current rules before relying on it.
                    <div className="mt-2 space-y-2">
                      {selected.result.flags.map((flag, i) => <div key={`${flag.name}-${i}`}><strong>{flag.name}</strong><p>{flag.text}</p></div>)}
                    </div>
                  </div>
                )}
              </section>
            ) : null}

            <div className="section-label eyebrow mt-5">All records</div>

            <section className="mt-3 divide-y divide-surface-edge overflow-hidden rounded-xl2 border border-surface-edge bg-surface">
              {checks.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center gap-3 p-4">
                  <button onClick={() => setManualId(item.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
                      <FileText className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {item.labelText.split(",").slice(0, 3).join(",") || "No label text"}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-[11px] text-ink-mute">
                        <Clock3 className="h-3 w-3" /> {formatDate(item.createdAt)} · {item.result.flags.length} findings
                      </span>
                    </span>
                  </button>
                  <TierChip tier={getTopTier(item.result)} />
                  <button
                    onClick={() => { removeCheck(item.id); if (selectedId === item.id) setManualId(null); }}
                    aria-label="Delete record"
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-mute hover:bg-danger-50 hover:text-danger-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </section>
          </>
        )}

        <footer className="footer-note mt-6 pb-6 text-center">
          Records are stored in this browser only. SafeSkin gives educational information, not medical advice.
        </footer>
      </main>
    </>
  );
}
