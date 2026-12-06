import database from "../data/rules_v2.3.json" with { type: "json" };
import type { Category, CheckInput, MatchFlag, MatchResult } from "./check-contract.ts";

type Rule = {
  id: string;
  canonical_name: string;
  category: Category;
  aliases?: string[];
  short_aliases?: string[];
  enabled: boolean;
  prescribed_path_applies: boolean;
  text_cosmetic: string;
  source: string;
  source_status: string;
};

const rules = database.rules as Rule[];
const order = database.matching_policy.priority_order;
const suffixes = new Set(["bp", "usp", "ip", "ep", "nf"]);
const FUZZY_THRESHOLD = 0.88;

export const RULES_VERSION = database.version;
export const rulesMetadata = {
  version: database.version,
  jurisdiction: database.jurisdiction,
  review_date: database.review_date,
  status_note: database.status_note,
  disclaimer: database.disclaimer,
};

/** Pure comparison normalisation: no OCR spelling/character substitutions. */
export function normalise(text: string): string[] {
  return text.toLowerCase().replace(/\u2019/g, "'")
    .replace(/[\n;|]/g, ",").replace(/[^a-z0-9,]+/g, " ")
    .split(",")
    .map((item) => item.split(/\s+/).filter((word) => word && !suffixes.has(word)).join(" "))
    .filter(Boolean);
}

/** SequenceMatcher's matching-block ratio (the reference's strings are <200 chars). */
function similarity(a: string, b: string): number {
  if (!a.length && !b.length) return 1;
  if (2 * Math.min(a.length, b.length) / (a.length + b.length) < FUZZY_THRESHOLD) return 0;
  const pending = [[0, a.length, 0, b.length]];
  let matched = 0;
  while (pending.length) {
    const [aStart, aEnd, bStart, bEnd] = pending.pop()!;
    let bestA = aStart, bestB = bStart, bestSize = 0;
    let previous = new Map<number, number>();
    for (let i = aStart; i < aEnd; i++) {
      const current = new Map<number, number>();
      for (let j = bStart; j < bEnd; j++) {
        if (a[i] !== b[j]) continue;
        const size = (previous.get(j - 1) ?? 0) + 1;
        current.set(j, size);
        // Keep the first equal-size block: earliest position in a, then b.
        if (size > bestSize) {
          bestA = i - size + 1;
          bestB = j - size + 1;
          bestSize = size;
        }
      }
      previous = current;
    }
    if (!bestSize) continue;
    matched += bestSize;
    if (aStart < bestA && bStart < bestB) pending.push([aStart, bestA, bStart, bestB]);
    if (bestA + bestSize < aEnd && bestB + bestSize < bEnd) {
      pending.push([bestA + bestSize, aEnd, bestB + bestSize, bEnd]);
    }
  }
  return 2 * matched / (a.length + b.length);
}

const prepared = rules.filter((rule) => rule.enabled).map((rule) => ({
  rule,
  aliases: (rule.aliases ?? []).map((alias) => normalise(alias).join(", ")).filter(Boolean),
  shorts: (rule.short_aliases ?? []).map((alias) => normalise(alias).join(", ")).filter(Boolean),
}));

type Candidate = {
  rule: Rule;
  start: number | null;
  end: number | null;
  kind: MatchFlag["match_type"];
  matched: string;
};

/** Mirrors the supplied Python reference; safe to bundle for the offline demo. */
export function matchIngredients(input: CheckInput): MatchResult {
  const makeFlag = (rule: Rule, matched: string, kind: MatchFlag["match_type"]): MatchFlag => ({
    rule_id: rule.id,
    name: rule.canonical_name,
    category: rule.category,
    matched_text: matched,
    match_type: kind,
    needs_review: kind === "fuzzy",
    text: input.prescribed === "yes" && rule.prescribed_path_applies
      ? database.context_question.prescribed_text : rule.text_cosmetic,
    source: rule.source,
    source_status: rule.source_status,
  });

  const special = (id: string, kind: MatchFlag["match_type"]): MatchResult => {
    const rule = rules.find((entry) => entry.id === id)!;
    return { flags: [makeFlag(rule, "", kind)], top_category: rule.category, rules_version: RULES_VERSION };
  };

  const items = normalise(input.confirmed_text);
  if (!input.has_panel || !items.length) return special("UNLIST-001", "no_panel");
  const joined = items.join(", ");
  const matches: Candidate[] = [];

  for (const { rule, aliases, shorts } of prepared) {
    for (const alias of aliases) {
      let position = joined.indexOf(alias);
      while (position !== -1) {
        const end = position + alias.length;
        if (!/[a-z0-9]/.test(joined[position - 1] ?? "") && !/[a-z0-9]/.test(joined[end] ?? "")) {
          matches.push({ rule, start: position, end, kind: "exact", matched: alias });
        }
        position = joined.indexOf(alias, position + 1);
      }
    }
    for (const alias of shorts) {
      if (items.includes(alias)) matches.push({ rule, start: null, end: null, kind: "short_alias", matched: alias });
    }
  }

  const exact = matches.filter((match) => match.kind === "exact");
  let offset = 0;
  for (const item of items) {
    const words = Array.from(item.matchAll(/[a-z0-9]+/g));
    for (const { rule, aliases } of prepared) {
      for (const alias of aliases) {
        if (alias.length < 8) continue;
        const count = alias.split(" ").length;
        for (let i = 0; i <= words.length - count; i++) {
          const candidate = words.slice(i, i + count).map((word) => word[0]).join(" ");
          const start = offset + words[i].index;
          const end = offset + words[i + count - 1].index + words[i + count - 1][0].length;
          if (candidate === alias || exact.some((match) => start < match.end! && match.start! < end)) continue;
          if (similarity(candidate, alias) >= FUZZY_THRESHOLD) {
            matches.push({ rule, start, end, kind: "fuzzy", matched: candidate });
          }
        }
      }
    }
    offset += item.length + 2;
  }

  // A specific compound/salt beats a shorter contained match from another rule.
  const kept = matches.filter((match) => match.start === null || !matches.some((other) =>
    other.rule.id !== match.rule.id && other.start !== null &&
    other.start <= match.start! && other.end! >= match.end! &&
    other.end! - other.start > match.end! - match.start!
  ));
  kept.sort((a, b) => Number(b.kind === "exact") - Number(a.kind === "exact"));
  const seen = new Set<string>();
  const flags: MatchFlag[] = [];
  for (const match of kept) {
    if (seen.has(match.rule.id)) continue;
    seen.add(match.rule.id);
    flags.push(makeFlag(match.rule, match.matched, match.kind));
  }
  if (!flags.length) return special("GREEN-001", "none");
  flags.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  return { flags, top_category: flags[0].category, rules_version: RULES_VERSION };
}
