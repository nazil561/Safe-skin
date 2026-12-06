"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Camera, Check, FileText, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { StepProgress } from "@/components/StepProgress";
import { AmbiguityPanel, detectAmbiguity } from "@/components/AmbiguityPanel";
import { SAMPLES } from "@/lib/samples";
import { clearCheckDraft, EMPTY_CHECK_DRAFT, getCheckDraftSnapshot, getServerCheckDraftSnapshot, readCheckDraft, subscribeCheckDraft, writeCheckDraft, type CheckDraft } from "@/lib/check-session";

const SAMPLE_TONE: Record<string, string> = {
  "Steroid cream": "risk-red",
  "Mercury cream": "risk-red",
  "Prescribed tube": "risk-red",
  "Unlabelled jar": "risk-amber",
  "Clean label": "risk-green",
  "Triple combo": "risk-red",
  "OCR typo": "risk-amber",
};

export default function CheckStep1() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const draftSnapshot = useSyncExternalStore(subscribeCheckDraft, getCheckDraftSnapshot, getServerCheckDraftSnapshot);
  const draft = useMemo(() => JSON.parse(draftSnapshot) as CheckDraft, [draftSnapshot]);
  const [ocrState, setOcrState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [ocrMessage, setOcrMessage] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);
  const ocrRunId = useRef(0);

  const ambig = useMemo(() => detectAmbiguity(draft.text, draft.hasPanel), [draft.text, draft.hasPanel]);

  useEffect(() => () => {
    ocrRunId.current += 1;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

  function setText(text: string) {
    writeCheckDraft({ ...draft, text, confirmed: false, sampleLabel: null });
  }

  async function readPhoto(file: File) {
    const runId = ++ocrRunId.current;
    writeCheckDraft({ ...draft, text: "", rawOcr: "", confirmed: false, sampleLabel: null });
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    const url = URL.createObjectURL(file);
    previewRef.current = url;
    setPreview(url);
    setOcrState("loading");
    setOcrMessage("Reading the label on this device…");
    let worker: Awaited<ReturnType<typeof import("tesseract.js").createWorker>> | undefined;
    try {
      const { createWorker } = await import("tesseract.js");
      worker = await createWorker("eng");
      const { data } = await worker.recognize(file);
      if (runId !== ocrRunId.current) return;
      const extracted = data.text.replace(/\s+/g, " ").trim();
      if (!extracted) throw new Error("No text found");
      writeCheckDraft({ ...readCheckDraft(), text: extracted, rawOcr: data.text, confirmed: false, sampleLabel: null });
      setOcrState("done");
      setOcrMessage("Text extracted locally. Review and correct it before continuing.");
    } catch {
      if (runId !== ocrRunId.current) return;
      setOcrState("error");
      setOcrMessage(navigator.onLine === false
        ? "Photo reading needs OCR model files on first use. Connect once or type the ingredient panel instead."
        : "We could not read that image. Check your connection for the first OCR download, try a clearer label, or type the ingredients instead.");
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {
          // OCR has already been reported; worker cleanup must not mask its result.
        }
      }
    }
  }

  function chooseSample(sample: (typeof SAMPLES)[number]) {
    ocrRunId.current += 1;
    writeCheckDraft({
      ...draft,
      text: sample.text,
      hasPanel: sample.hasPanel,
      confirmed: false,
      sampleLabel: sample.label,
      rawOcr: "",
    });
    setOcrState("idle");
    setOcrMessage("");
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreview(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function clearDraft() {
    ocrRunId.current += 1;
    clearCheckDraft();
    writeCheckDraft({ ...EMPTY_CHECK_DRAFT });
    setOcrState("idle");
    setOcrMessage("");
    setPreview(null);
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    if (fileRef.current) fileRef.current.value = "";
  }

  const canContinue = draft.confirmed && draft.consent && (!draft.hasPanel || draft.text.trim().length > 0);

  function continueToContext() {
    if (!canContinue) return;
    writeCheckDraft(draft);
    router.push("/check/prescribed");
  }

  return (
    <>
      <TopBar back />
      <motion.main
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.24 }}
        className="check-page px-5 pb-10 pt-5 md:px-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-brand-600">Step 1 of 3 · label</div>
            <h1 className="display mt-1 text-2xl font-semibold md:text-3xl">Start with the label.</h1>
          </div>
          <StepProgress step={1} />
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          Add the ingredient panel, then review every character. SafeSkin checks declared text only; it does not inspect what is inside a product.
        </p>

        <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,0.7fr)] xl:items-start">
          <section className="card p-4 md:p-5" aria-labelledby="label-entry-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="label-entry-title" className="text-sm font-semibold">Choose a way to enter the label</h2>
              {draft.sampleLabel ? <span className="tag tag-amber">Synthetic sample · {draft.sampleLabel}</span> : null}
            </div>

            <div className="mt-3 flex flex-wrap gap-2" aria-label="Synthetic example labels">
              {SAMPLES.map((sample, index) => (
                <motion.button
                  key={sample.label}
                  type="button"
                  onClick={() => chooseSample(sample)}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                  aria-pressed={draft.sampleLabel === sample.label}
                  className={`sample-chip ${draft.sampleLabel === sample.label ? "sample-chip-selected" : ""}`}
                  style={{ animationDelay: reduceMotion ? undefined : `${index * 35}ms` }}
                >
                  <span className={`risk-dot ${SAMPLE_TONE[sample.label] ?? "risk-neutral"}`} />
                  {sample.label}
                </motion.button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink-mute">Examples are synthetic and are not real product assessments.</p>

            <div className="mt-5 rounded-xl border border-surface-edge bg-surface-dim p-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold"><Camera className="h-4 w-4 text-brand-700" /> Read a photo on this device</div>
                  <p className="mt-1 text-xs text-ink-mute">Tesseract processes the photo in this browser. jsDelivr supplies the OCR files; the asset host does not receive your image or recognized text.</p>
                </div>
                <span className="tag tag-green shrink-0">Photo stays local</span>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="sr-only"
                aria-label="Choose a label photo for on-device text extraction"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (file) void readPhoto(file);
                }}
              />
              <button type="button" onClick={() => fileRef.current?.click()} disabled={ocrState === "loading"} className="btn-outline mt-3">
                {ocrState === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                {ocrState === "loading" ? "Reading photo…" : "Choose label photo"}
              </button>
              {preview ? (
                <Image src={preview} alt="Selected label photo preview, kept on this device" width={640} height={480} unoptimized className="mt-3 max-h-48 w-full rounded-lg border border-surface-edge object-contain" />
              ) : null}
              {ocrMessage ? <p role="status" className={`mt-2 text-xs ${ocrState === "error" ? "text-danger-700" : "text-ink-soft"}`}>{ocrMessage}</p> : null}
              {draft.rawOcr ? (
                <details className="mt-2 text-xs text-ink-mute">
                  <summary>View raw OCR text (local only)</summary>
                  <pre className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap rounded-lg bg-surface px-3 py-2 font-sans">{draft.rawOcr}</pre>
                  <p className="mt-1">Raw OCR is retained in this tab only. It is never included in the server request.</p>
                </details>
              ) : null}
            </div>

            <label htmlFor="label-text" className="mt-5 block text-sm font-semibold">Ingredient-panel text</label>
            <textarea
              id="label-text"
              value={draft.text}
              disabled={ocrState === "loading"}
              onChange={(event) => setText(event.target.value)}
              maxLength={8000}
              rows={6}
              className="input mt-1 min-h-[120px] resize-y text-base sm:text-sm"
              placeholder="Type or paste the full ingredient list…"
              aria-describedby="label-help label-count"
            />
            <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs text-ink-mute">
              <span id="label-help">Keep the panel text separate from product claims or marketing copy.</span>
              <span id="label-count">{draft.text.length.toLocaleString()} / 8,000</span>
            </div>
            <AmbiguityPanel items={ambig} />

            <label className="choice-row mt-4">
              <input
                type="checkbox"
                checked={draft.hasPanel}
                onChange={(event) => writeCheckDraft({ ...draft, hasPanel: event.target.checked, confirmed: false })}
              />
              <span>There is a readable ingredient panel on the product.</span>
            </label>

            <label className="choice-row mt-2">
              <input
                type="checkbox"
                checked={draft.confirmed}
                onChange={(event) => writeCheckDraft({ ...draft, confirmed: event.target.checked })}
                disabled={!draft.sampleLabel && draft.hasPanel && !draft.text.trim()}
              />
              <span>
                {draft.sampleLabel
                  ? "I understand this is a synthetic example, not an actual product label."
                  : draft.hasPanel
                    ? "I reviewed and corrected the text against the physical label."
                    : "I confirmed that the product has no readable ingredient panel."}
              </span>
            </label>

            <label className="choice-row choice-row-privacy mt-2">
              <input
                type="checkbox"
                checked={draft.consent}
                onChange={(event) => writeCheckDraft({ ...draft, consent: event.target.checked })}
              />
              <span>I agree to send the confirmed ingredient text and my panel/prescription answers to SafeSkin for matching.</span>
            </label>
            <p className="mt-2 rounded-lg bg-surface-dim px-3 py-2 text-xs leading-relaxed text-ink-mute">
              The photo and raw OCR stay in this tab; the unfinished draft is kept in this tab’s session storage so you can go back. On first OCR use, the browser fetches the Tesseract worker and English model from jsDelivr, which does not receive your image or OCR text. A PDF is generated only if you request it. SafeSkin does not store the request; saving the result in this browser is a separate choice.
            </p>

            {!draft.consent ? <p className="mt-2 text-xs text-ink-mute">Agree to the data handling note to continue.</p> : null}

            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" onClick={clearDraft} className="btn-outline">
                <RotateCcw className="h-4 w-4" /> Start over
              </button>
              <button
                type="button"
                disabled={!canContinue}
                onClick={continueToContext}
                className="btn-primary ml-auto"
              >
                Continue <Check className="h-4 w-4" />
              </button>
            </div>
          </section>

          <aside className="check-rail">
            <div className="card p-4 md:p-5">
              <div className="flex items-center gap-2 text-brand-700">
                <ShieldCheck className="h-4 w-4" />
                <span className="eyebrow text-brand-700">A careful review</span>
              </div>
              <h2 className="display mt-3 text-xl font-semibold">A label check, not a diagnosis.</h2>
              <ol className="mt-4 space-y-3 text-sm text-ink-soft">
                <li className="flex gap-3"><span className="step-number">1</span><span>Enter or photograph the label; OCR runs on this device.</span></li>
                <li className="flex gap-3"><span className="step-number">2</span><span>Correct and confirm the text, then choose the prescription context.</span></li>
                <li className="flex gap-3"><span className="step-number">3</span><span>Review rule matches, source status, and limitations.</span></li>
              </ol>
              <div className="mt-5 border-t border-surface-edge pt-4 text-xs leading-relaxed text-ink-mute">
                SafeSkin cannot detect undeclared ingredients, verify composition, measure amounts, diagnose, or replace professional advice.
              </div>
            </div>
          </aside>
        </div>
      </motion.main>
    </>
  );
}
