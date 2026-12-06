"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowLeft, Download, FileCheck2, History, Loader2, RotateCcw, Save, ShieldAlert } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { StepProgress } from "@/components/StepProgress";
import { TierChip } from "@/components/TierChip";
import { MatchFlagCard } from "@/components/MatchFlagCard";
import type { MatchResult } from "@/lib/check-contract";
import { matchIngredients } from "@/lib/matcher";
import { SAMPLES } from "@/lib/samples";
import { clearCheckDraft, getCheckDraftSnapshot, getServerCheckDraftSnapshot, hasReadyCheck, subscribeCheckDraft, toCheckInput, type CheckDraft } from "@/lib/check-session";
import { saveCheck } from "@/lib/client-store";

type ResultMode = "server" | "offline-sample";
type ResultView =
  | { draftKey: string; attempt: number; status: "loading" }
  | { draftKey: string; attempt: number; status: "ready"; result: MatchResult; mode: ResultMode }
  | { draftKey: string; attempt: number; status: "error"; error: string };

function isMatchResult(value: unknown): value is MatchResult {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<MatchResult>;
  return typeof candidate.top_category === "string"
    && typeof candidate.rules_version === "string"
    && Array.isArray(candidate.flags)
    && candidate.flags.every((flag) => flag && typeof flag.rule_id === "string" && typeof flag.text === "string");
}

function isExactSyntheticSample(draft: CheckDraft): boolean {
  const sample = SAMPLES.find((item) => item.label === draft.sampleLabel);
  return Boolean(sample && sample.text === draft.text && sample.hasPanel === draft.hasPanel);
}

function errorMessage(value: unknown): string {
  return value instanceof Error ? value.message : "The label review could not be completed.";
}

export default function ResultStep() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const draftSnapshot = useSyncExternalStore(subscribeCheckDraft, getCheckDraftSnapshot, getServerCheckDraftSnapshot);
  const draft = useMemo(() => JSON.parse(draftSnapshot) as CheckDraft, [draftSnapshot]);
  const readyDraft = hasReadyCheck(draft) ? draft : null;
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const [view, setView] = useState<ResultView>({ draftKey: "", attempt: -1, status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [reportState, setReportState] = useState<"idle" | "loading" | "error">("idle");
  const [reportError, setReportError] = useState("");
  const [savedRecord, setSavedRecord] = useState<{ draftKey: string; id: string } | null>(null);
  const savedId = savedRecord?.draftKey === draftSnapshot ? savedRecord.id : null;
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!readyDraft) {
      if (hydrated) router.replace("/check");
      return;
    }
    const current = readyDraft;
    const draftKey = draftSnapshot;
    const requestAttempt = attempt;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort("timeout"), 15_000);
    const input = toCheckInput(current);

    async function run() {
      try {
        const response = await fetch("/api/check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
          cache: "no-store",
          signal: controller.signal,
        });
        const body: unknown = await response.json();
        if (!response.ok) {
          const message = body && typeof body === "object" && "error" in body
            && body.error && typeof body.error === "object" && "message" in body.error
            ? String(body.error.message) : "The server could not check this label.";
          throw new Error(message);
        }
        if (!isMatchResult(body)) throw new Error("The server returned an unreadable result. Please retry.");
        if (controller.signal.aborted) return;
        setView({ draftKey, attempt: requestAttempt, status: "ready", result: body, mode: "server" });
      } catch (caught) {
        if (controller.signal.aborted && controller.signal.reason !== "timeout") return;
        if (caught instanceof TypeError && isExactSyntheticSample(current)) {
          setView({ draftKey, attempt: requestAttempt, status: "ready", result: matchIngredients(input), mode: "offline-sample" });
          return;
        }
        setView({
          draftKey,
          attempt: requestAttempt,
          status: "error",
          error: caught instanceof TypeError
            ? "The SafeSkin server is unavailable. Reconnect and retry; offline mode is limited to the built-in synthetic examples."
            : controller.signal.reason === "timeout"
              ? "The check took too long. Please retry when your connection is stable."
              : errorMessage(caught),
        });
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void run();
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [attempt, draftSnapshot, hydrated, readyDraft, router]);

  const viewIsCurrent = view.draftKey === draftSnapshot && view.attempt === attempt;
  const currentView: ResultView = viewIsCurrent
    ? view
    : { draftKey: draftSnapshot, attempt, status: "loading" };
  const status = currentView.status;
  const result = currentView.status === "ready" ? currentView.result : null;
  const mode = currentView.status === "ready" ? currentView.mode : "server";
  const error = currentView.status === "error" ? currentView.error : "";

  const downloadReport = useCallback(async () => {
    if (!readyDraft || !result || mode !== "server") return;
    setReportState("loading");
    setReportError("");
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toCheckInput(readyDraft)),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null) as { error?: { message?: string } } | null;
        throw new Error(body?.error?.message ?? "The report could not be generated. Please retry.");
      }
      if (!response.headers.get("content-type")?.startsWith("application/pdf")) {
        throw new Error("The server did not return a PDF. Please retry.");
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "safeskin-report.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1_000);
      setReportState("idle");
    } catch (caught) {
      setReportState("error");
      setReportError(errorMessage(caught));
    }
  }, [mode, readyDraft, result]);

  function saveToDevice() {
    if (!readyDraft || !result || mode !== "server") return;
    setSaveError("");
    const saved = saveCheck({
      labelText: readyDraft.hasPanel ? readyDraft.text : "",
      hasPanel: readyDraft.hasPanel,
      prescribed: readyDraft.prescribed,
      result,
      resultMode: "server",
    });
    if (saved.persisted) setSavedRecord({ draftKey: draftSnapshot, id: saved.id });
    else setSaveError("Browser storage is unavailable, so this review could not be saved.");
  }

  function startAnother() {
    clearCheckDraft();
    router.push("/check");
  }

  return (
    <>
      <TopBar back backHref="/check/prescribed" />
      <main className="px-5 pb-10 pt-5 md:px-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-brand-600">Step 3 of 3 · result</div>
            <h1 className="display mt-1 text-2xl font-semibold md:text-3xl">Review the rule matches.</h1>
          </div>
          <StepProgress step={3} />
        </div>

        {status === "loading" ? (
          <section className="card mt-5 p-5" aria-live="polite" aria-busy="true">
            <div className="flex items-center gap-3"><Loader2 className="h-5 w-5 animate-spin text-brand-700" /><div><h2 className="text-sm font-semibold">Checking confirmed text</h2><p className="mt-1 text-xs text-ink-mute">Comparing the text with rule set 2.3. No image is sent.</p></div></div>
            <div className="mt-5 grid gap-3"><div className="skeleton h-20 rounded-xl" /><div className="skeleton h-28 rounded-xl" /></div>
          </section>
        ) : null}

        {status === "error" ? (
          <section className="card mt-5 border-l-4 border-l-danger-500 p-5" role="alert">
            <div className="flex items-start gap-3"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-700" /><div><h2 className="font-semibold">We couldn’t complete the check.</h2><p className="mt-1 text-sm text-ink-soft">{error}</p></div></div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={() => setAttempt((value) => value + 1)} className="btn-primary"><RotateCcw className="h-4 w-4" /> Retry</button>
              <button type="button" onClick={() => router.push("/check")} className="btn-outline"><ArrowLeft className="h-4 w-4" /> Edit label</button>
            </div>
          </section>
        ) : null}

        {status === "ready" && result ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.25 }}
            className="mt-5"
          >
            {mode === "offline-sample" ? (
              <div className="mb-4 rounded-xl border border-warn-100 bg-warn-50 p-4 text-sm text-warn-700" role="status">
                <strong>Offline sample preview.</strong> The server could not be reached, so this synthetic example was matched locally. It is not a product assessment. PDF export and local history save are unavailable in this mode.
              </div>
            ) : null}

            {draft?.sampleLabel ? <div className="mb-4 rounded-xl border border-brand-100 bg-brand-50 p-3 text-xs text-brand-700">Synthetic example: {draft.sampleLabel}. These results describe the listed example only, not a real product.</div> : null}

            <section className={`result-summary ${result.top_category.startsWith("RED") ? "result-danger" : result.top_category.startsWith("AMBER") ? "result-warning" : "result-clear"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><div className="eyebrow text-ink-mute">Rule-set result</div><div className="mt-2"><TierChip tier={result.top_category} /></div></div>
                <span className="tag">Rules v{result.rules_version} · {mode === "server" ? "server matched" : "local sample"}</span>
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
                {result.top_category === "GREEN_NO_FLAGS"
                  ? "No configured rule matched this declared text. Compare the checked text below with the ingredient panel: missing or misread names cannot be checked. This is not a safety guarantee and does not verify product composition."
                  : result.top_category === "AMBER_UNLISTED"
                    ? "The panel is missing or unreadable, so these rules cannot check the declared ingredients."
                    : "One or more configured rules matched the confirmed label text. Review the finding, source status, and limitations below."}
              </p>
            </section>

            <section className="card mt-4 p-4" aria-labelledby="checked-input-title">
              <h2 id="checked-input-title" className="text-sm font-semibold">Text used for this result</h2>
              <p className="mt-1 text-xs text-ink-mute">This is the confirmed ingredient-panel text used for matching, not the photo or raw OCR.</p>
              <p data-testid="checked-label-text" className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-surface-edge bg-surface-dim p-3 text-sm text-ink-soft">
                {readyDraft?.hasPanel ? readyDraft.text : "No readable ingredient panel was confirmed; no ingredient text was sent."}
              </p>
              <p className="mt-2 text-xs text-ink-mute">
                Panel: {readyDraft?.hasPanel ? "readable" : "not readable"}. Prescription answer: {readyDraft?.prescribed === "yes" ? "Yes" : readyDraft?.prescribed === "no" ? "No" : "Not sure"}.
              </p>
              <button type="button" onClick={() => router.push("/check")} className="btn-outline mt-3">Review or correct label text</button>
            </section>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="section-label eyebrow">Findings · {result.flags.length}</h2>
              <span className="text-xs text-ink-mute">Matches are based on declared text only</span>
            </div>
            <div className="mt-3 space-y-3">
              {result.flags.map((flag, index) => <MatchFlagCard key={`${flag.rule_id}-${index}`} flag={flag} index={index} />)}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-xl border border-surface-edge bg-surface-dim p-4 text-xs leading-relaxed text-ink-soft">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
              <p>This is educational label-text matching, not diagnosis, testing, or medical advice. It cannot detect undeclared ingredients or measure concentrations. Do not start, stop, or change prescribed treatment based on this result.</p>
            </div>

            <section className="card mt-5 p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="text-sm font-semibold">Keep or export this review</h2><p className="mt-1 text-xs text-ink-mute">History stays in this browser only. The server does not save your request.</p></div>
                <div className="flex flex-wrap gap-2">
                  {mode === "server" ? (
                    <>
                      {savedId ? <Link href={`/history?check=${savedId}`} className="btn-outline"><History className="h-4 w-4" /> Saved on this device</Link> : <button type="button" onClick={saveToDevice} className="btn-outline"><Save className="h-4 w-4" /> Save to this device</button>}
                      <button type="button" onClick={downloadReport} disabled={reportState === "loading"} className="btn-primary">
                        {reportState === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                        {reportState === "loading" ? "Preparing PDF…" : "Download PDF"}
                      </button>
                    </>
                  ) : <span className="tag tag-amber">Sample preview only</span>}
                </div>
              </div>
              {savedId ? <p className="mt-3 flex items-center gap-2 text-xs text-safe-700" role="status"><FileCheck2 className="h-4 w-4" /> Saved in browser history.</p> : null}
              {saveError ? <p className="mt-3 text-xs text-danger-700" role="alert">{saveError}</p> : null}
              {reportError ? <p className="mt-3 text-xs text-danger-700" role="alert">{reportError}</p> : null}
            </section>

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={() => router.push("/check/prescribed")} className="btn-outline"><ArrowLeft className="h-4 w-4" /> Back to context</button>
              <button type="button" onClick={startAnother} className="btn-primary ml-auto"><RotateCcw className="h-4 w-4" /> Check another label</button>
            </div>
          </motion.div>
        ) : null}
      </main>
    </>
  );
}
