import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { MatchFlag } from "@/lib/check-contract";

const CATEGORY_TONE: Record<MatchFlag["category"], string> = {
  RED_BANNED_TOXIC: "border-l-danger-500",
  RED_PRESCRIPTION_STEROID: "border-l-danger-500",
  AMBER_NOT_PERMITTED_COSMETIC: "border-l-warn-500",
  AMBER_UNLISTED: "border-l-warn-500",
  AMBER_CAUTION: "border-l-warn-500",
  GREEN_NO_FLAGS: "border-l-safe-500",
};

function matchLabel(type: MatchFlag["match_type"]): string {
  switch (type) {
    case "exact": return "Exact text match";
    case "short_alias": return "Recognized abbreviation";
    case "fuzzy": return "Possible typo";
    case "no_panel": return "No readable panel";
    case "none": return "No configured rule matched";
  }
}

export function MatchFlagCard({ flag, index }: { flag: MatchFlag; index: number }) {
  const reduceMotion = useReducedMotion();
  const Icon = flag.needs_review ? AlertTriangle : flag.category.startsWith("GREEN") ? CheckCircle2 : Info;

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : index * 0.06 }}
      className={`match-card border-l-4 ${CATEGORY_TONE[flag.category]}`}
      aria-label={`Finding: ${flag.name}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${flag.needs_review ? "text-warn-700" : "text-brand-700"}`} aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">{flag.name}</h2>
            {flag.matched_text ? <p className="mt-1 break-words text-xs text-ink-mute">Matched text: “{flag.matched_text}”</p> : null}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          <span className={`match-type ${flag.needs_review ? "match-type-warning" : ""}`}>{matchLabel(flag.match_type)}</span>
          <span className="match-type">Source: {flag.source_status}</span>
        </div>
      </div>

      {flag.needs_review ? (
        <p className="mt-3 rounded-lg bg-warn-50 px-3 py-2 text-xs font-medium text-warn-700">
          Check the physical label yourself. This possible match may be an OCR or spelling error.
        </p>
      ) : null}

      <p className="mt-3 text-sm leading-relaxed text-ink-soft">{flag.text}</p>

      <details className="match-source mt-3">
        <summary>Rule and source details</summary>
        <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-[auto_1fr]">
          <dt className="font-semibold text-ink">Rule ID</dt><dd>{flag.rule_id}</dd>
          <dt className="font-semibold text-ink">Match type</dt><dd>{matchLabel(flag.match_type)}</dd>
          <dt className="font-semibold text-ink">Source status</dt><dd>{flag.source_status}</dd>
          <dt className="font-semibold text-ink">Source</dt><dd className="break-words">{flag.source}</dd>
        </dl>
      </details>
    </motion.article>
  );
}
