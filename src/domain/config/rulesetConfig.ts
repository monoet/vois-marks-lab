/**
 * RulesetConfig — serializable toggle set for Marks Lab playtest.
 * All booleans default to FALSE to keep the baseline minimal.
 */
export interface RulesetConfig {
  /** Marks decay by 1 stack each turn end. */
  marksDecayEachTurn: boolean;
  /** When true: duplicate marks stack with +1 duration per stack. When false: refresh duration. */
  duplicateMarksStack: boolean;
  /** When duplicateMarksStack is false: true = extend duration by +1, false = refresh duration to 3. */
  duplicateMarksExtendDuration: boolean;
  /** Detonate removes ALL marks, not just the targeted one. */
  detonateRemovesAll: boolean;
  /** Absorb converts marks into SP/resource gain. */
  absorbEnabled: boolean;
  /** Enemy reacts to being marked (counter-attack). */
  enemyReactionsEnabled: boolean;
  /** Recipe combos (specific mark combos trigger special effects). */
  recipeCombosEnabled: boolean;
  /** Emergent thresholds (marks at N stacks trigger state changes). */
  emergentThresholdsEnabled: boolean;
}

export const DEFAULT_CONFIG: RulesetConfig = {
  marksDecayEachTurn: false,
  duplicateMarksStack: false,
  duplicateMarksExtendDuration: false,
  detonateRemovesAll: false,
  absorbEnabled: true,
  enemyReactionsEnabled: false,
  recipeCombosEnabled: false,
  emergentThresholdsEnabled: false,
};
