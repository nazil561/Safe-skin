"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, BookOpenCheck, FileCheck2, History, ImageOff, ScanLine, ShieldCheck } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { TierChip } from "@/components/TierChip";
import { matchIngredients } from "@/lib/matcher";
import { clearCheckDraft } from "@/lib/check-session";
import { SAMPLES } from "@/lib/samples";
import { TIER_LABELS } from "@/lib/rules";

const DEMO_ITEMS = ["Mercury", "Clobetasol Propionate", "Hydroquinone", "Tretinoin", "Glycerin", "Niacinamide"];

const FLOW = [
  { step: "01", title: "Capture", body: "Type the ingredient panel or use on-device OCR from a photo.", Icon: ScanLine },
  { step: "02", title: "Confirm", body: "Correct the text and choose the prescription context. Only confirmed text is sent.", Icon: FileCheck2 },
  { step: "03", title: "Review", body: "See rule matches, source status, limitations, and an optional PDF report.", Icon: BookOpenCheck },
];

const TOOLS = [
  { href: "/skin", title: "Skin profile", body: "Optional notes, saved only in this browser.", Icon: ShieldCheck },
  { href: "/eval", title: "Rule benchmark", body: "Inspect the fixed synthetic sample set.", Icon: BookOpenCheck },
  { href: "/history", title: "Saved reviews", body: "Revisit only reviews you chose to save.", Icon: History },
];

export default function Home() {
  const [picked, setPicked] = useState<string[]>(["Glycerin", "Niacinamide"]);
  const reduceMotion = useReducedMotion();
  const result = useMemo(() => matchIngredients({
    confirmed_text: picked.join(", "),
    has_panel: true,
    prescribed: "no",
  }), [picked]);

  function toggle(name: string) {
    setPicked((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  }

  return (
    <>
      <div className="lg:hidden"><TopBar /></div>
      <main className="home-page px-4 pb-10 pt-5 md:px-0 lg:pt-8">
        <section className="home-hero grid gap-5 xl:grid-cols-[1.05fr_0.95fr] xl:items-stretch">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28 }}
            className="home-intro"
          >
            <div className="eyebrow text-brand-700">Cosmetic label review · Pakistan rules</div>
            <h1 className="display mt-4 max-w-2xl text-4xl font-semibold leading-[1.05] md:text-6xl">
              Read the label.<br /><em className="home-emphasis">Review the match.</em>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-ink-soft">
              SafeSkin compares confirmed ingredient-panel text with a curated rule set. It is educational label matching—not a diagnosis or product test.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/check" onClick={clearCheckDraft} className="btn-primary">
                Check a label <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how-it-works" className="btn-outline">How it works</a>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-xs">
              <span className="tag tag-green"><ImageOff className="h-3.5 w-3.5" /> Photos stay on device</span>
              <span className="tag">Confirmed text only</span>
              <span className="tag">Local history is opt-in</span>
            </div>
          </motion.div>

          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, delay: reduceMotion ? 0 : 0.06 }}
            className="sample-preview card p-4 md:p-5"
            aria-labelledby="sample-preview-title"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><div className="eyebrow text-brand-700">Interactive sample</div><h2 id="sample-preview-title" className="display mt-1 text-xl font-semibold">Explore the rule set.</h2></div>
              <span className="tag tag-amber">Synthetic · not a product check</span>
            </div>
            <p className="mt-2 text-xs text-ink-mute">Tap ingredient names to preview how rule version {result.rules_version} responds locally.</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {DEMO_ITEMS.map((item) => {
                const selected = picked.includes(item);
                return (
                  <motion.button
                    key={item}
                    type="button"
                    onClick={() => toggle(item)}
                    whileHover={reduceMotion ? undefined : { y: -2 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    aria-pressed={selected}
                    className={`sample-chip ${selected ? "sample-chip-selected" : ""}`}
                  >
                    {item}
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-5 rounded-xl border border-surface-edge bg-surface-dim p-4" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink-mute">LOCAL RULE PREVIEW</span>
                <TierChip tier={result.top_category} />
              </div>
              <div className="mt-3 text-sm font-semibold">{TIER_LABELS[result.top_category]}</div>
              <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                {result.flags.length} configured {result.flags.length === 1 ? "finding" : "findings"}. A no-match preview is not a safety guarantee.
              </p>
              {result.flags.length ? (
                <ul className="mt-3 space-y-2 border-t border-surface-edge pt-3 text-xs">
                  {result.flags.slice(0, 2).map((flag) => <li key={flag.rule_id} className="flex items-start justify-between gap-3"><span>{flag.name}</span><span className="shrink-0 text-ink-mute">{flag.match_type}</span></li>)}
                </ul>
              ) : null}
            </div>
          </motion.section>
        </section>

        <section className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="What the app does">
          {[
            { value: "2.3", label: "curated rule set" },
            { value: String(SAMPLES.length), label: "synthetic examples" },
            { value: "Local", label: "photo OCR" },
            { value: "None", label: "photo uploads" },
          ].map((item, index) => (
            <motion.div
              key={item.label}
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : index * 0.04 }}
              className="metric-card"
            >
              <div className="display text-2xl font-semibold">{item.value}</div>
              <div className="mt-1 text-xs text-ink-mute">{item.label}</div>
            </motion.div>
          ))}
        </section>

        <section id="how-it-works" className="mt-9 scroll-mt-24">
          <div className="eyebrow text-brand-700">A transparent three-step flow</div>
          <h2 className="display mt-2 text-2xl font-semibold md:text-3xl">Careful in. Clearer out.</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {FLOW.map(({ step, title, body, Icon }, index) => (
              <motion.article
                key={step}
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.22, delay: reduceMotion ? 0 : index * 0.05 }}
                className="flow-card"
              >
                <div className="flex items-center justify-between"><span className="flow-number">{step}</span><span className="flow-icon"><Icon className="h-4 w-4" /></span></div>
                <h3 className="display mt-4 text-lg font-semibold">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{body}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="mt-9">
          <div className="eyebrow text-brand-700">More tools</div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {TOOLS.map(({ href, title, body, Icon }) => (
              <Link key={href} href={href} className="tool-card">
                <span className="flow-icon"><Icon className="h-4 w-4" /></span>
                <span><span className="block text-sm font-semibold">{title}</span><span className="mt-1 block text-xs text-ink-mute">{body}</span></span>
                <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-ink-mute" />
              </Link>
            ))}
          </div>
        </section>

        <footer className="footer-note mt-8 pb-6 text-center">
          Only confirmed ingredient text and your panel/prescription answers are sent for matching. Photos are not sent. The server does not save requests; saved reviews and skin-profile notes stay in this browser.
          <br />SafeSkin is educational label-text matching, not medical advice or a composition test.
        </footer>
      </main>
    </>
  );
}
