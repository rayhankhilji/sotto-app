/**
 * The shape of src/data/examples.json, which site/sync.ts copies from the Sotto monorepo
 * (design/examples/examples.json, produced by @sotto/core). A dependency-free mirror of
 * design/examples/types.ts there and of the @sotto/contracts types it uses; change them together.
 * parseExamples() checks the file at the boundary.
 */
export type AgentKind = "claude-code" | "codex" | "cursor" | "gemini-cli" | "other";

export interface TermUse {
  term: string;
  entryId: string;
  replaces?: string;
  settles: string;
  gloss?: string;
}

export interface FidelityReport {
  specificsPreserved: boolean;
  untracedClaims: string[];
  ungroundedTerms: string[];
}

export interface Intent {
  outcome: string;
  specifics: string[];
  constraints: string[];
  avoid: string[];
  doneWhen: string[];
  keep: string[];
  suggestions: string[];
  scope: "minimal" | "normal" | "ambitious";
}
