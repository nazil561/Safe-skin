"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { CircleHelp, Pill, ShoppingBag } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { StepProgress } from "@/components/StepProgress";
import { getCheckDraftSnapshot, getServerCheckDraftSnapshot, subscribeCheckDraft, writeCheckDraft, type CheckDraft } from "@/lib/check-session";
import type { PrescriptionAnswer } from "@/lib/check-contract";

const OPTIONS: { value: PrescriptionAnswer; label: string; detail: string; Icon: typeof Pill }[] = [
  { value: "yes", label: "Yes", detail: "Prescribed or dispensed for me", Icon: Pill },
  { value: "no", label: "No", detail: "Not prescribed for me", Icon: ShoppingBag },
  { value: "not_sure", label: "Not sure", detail: "I cannot confirm", Icon: CircleHelp },
];

export default function PrescribedStep() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const draftSnapshot = useSyncExternalStore(subscribeCheckDraft, getCheckDraftSnapshot, getServerCheckDraftSnapshot);
  const draft = useMemo(() => JSON.parse(draftSnapshot) as CheckDraft, [draftSnapshot]);
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);

  useEffect(() => {
    if (hydrated && (!draft.confirmed || !draft.consent)) {
      router.replace("/check");
    }
  }, [draft.confirmed, draft.consent, hydrated, router]);

  if (!hydrated || !draft.confirmed || !draft.consent) {
    return <><TopBar back backHref="/check" /><main className="px-5 pt-5 md:px-0"><div className="card p-5 text-sm text-ink-mute">Restoring your review…</div></main></>;
  }

  function choose(value: PrescriptionAnswer) {
    writeCheckDraft({ ...draft, prescribed: value });
  }

  function submit() {
    if (!draft.prescribed) return;
    writeCheckDraft(draft);
    router.push("/check/result");
  }

  return (
    <>
      <TopBar back backHref="/check" />
      <motion.main
        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.24 }}
        className="px-5 pb-10 pt-5 md:px-0"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-brand-600">Step 2 of 3 · context</div>
            <h1 className="display mt-1 text-2xl font-semibold md:text-3xl">Was it prescribed for you?</h1>
          </div>
          <StepProgress step={2} />
        </div>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
          The shared rules may use different wording for a product prescribed to you. Choose one answer to continue; we do not assume “No.”
        </p>

        <fieldset className="mt-5 grid gap-3 md:grid-cols-3">
          <legend className="sr-only">Prescription status</legend>
          {OPTIONS.map(({ value, label, detail, Icon }) => {
            const selected = draft.prescribed === value;
            return (
              <label key={value} className={`prescription-option ${selected ? "prescription-option-selected" : ""}`}>
                <input type="radio" name="prescribed" value={value} checked={selected} onChange={() => choose(value)} />
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon className="h-5 w-5" /></span>
                <span className="min-w-0"><span className="block text-sm font-semibold">{label}</span><span className="mt-0.5 block text-xs text-ink-mute">{detail}</span></span>
              </label>
            );
          })}
        </fieldset>

        <div className="mt-4 rounded-xl border border-surface-edge bg-surface-dim p-4 text-sm leading-relaxed text-ink-soft">
          <strong className="text-ink">Important:</strong> do not start, stop, or change prescribed treatment based on this tool. Contact your prescriber or pharmacist with questions.
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => router.push("/check")} className="btn-outline">Back to label</button>
          <button type="button" onClick={submit} disabled={!draft.prescribed} className="btn-primary ml-auto">Review matches</button>
        </div>
      </motion.main>
    </>
  );
}
