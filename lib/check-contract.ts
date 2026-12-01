export type Category =
  | "RED_BANNED_TOXIC"
  | "RED_PRESCRIPTION_STEROID"
  | "AMBER_NOT_PERMITTED_COSMETIC"
  | "AMBER_UNLISTED"
  | "AMBER_CAUTION"
  | "GREEN_NO_FLAGS";

export type PrescriptionAnswer = "yes" | "no" | "not_sure";

/** Submit only after the ingredient-panel text has been reviewed and confirmed. */
export type CheckInput = {
  confirmed_text: string;
  has_panel: boolean;
  prescribed: PrescriptionAnswer;
};

export type MatchFlag = {
  rule_id: string;
  name: string;
  category: Category;
  matched_text: string;
  match_type: "exact" | "short_alias" | "fuzzy" | "no_panel" | "none";
  needs_review: boolean;
  text: string;
  source: string;
  source_status: string;
};

export type MatchResult = {
  flags: MatchFlag[];
  top_category: Category;
  rules_version: string;
};
