import type { RulesetConfig } from "../config/rulesetConfig";

export type MarkType =
  | "lunar"
  | "solar"
  | "psy"
  | "white_vein"
  | "forge"
  | "nova";

export type CombatActionType =
  | "apply_mark"
  | "detonate"
  | "absorb"
  | "wait"
  | "cleanse";

export interface MarkInstance {
  type: MarkType;
  stacks: number;
  duration: number;
  intensity: number;
  sourceId?: string;
}

export interface CombatantState {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  sp: number;
  maxSp: number;
  marks: MarkInstance[];
  traits: string[];
}

export interface MarksLabMetrics {
  marksApplied: number;
  detonations: number;
  absorptions: number;
  combosTriggered: number;
  deadTurns: number;
  totalDamage: number;
  totalResourceGained: number;
}

export interface MarksLabState {
  turn: number;
  party: CombatantState[];
  enemies: CombatantState[];
  log: string[];
  metrics: MarksLabMetrics;
  config: RulesetConfig;
}

export interface CombatAction {
  type: CombatActionType;
  actorId: string;
  targetId?: string;
  markType?: MarkType;
}

export interface MarkRulesetStrategy {
  id: string;
  label: string;
  description: string;

  applyAction(
    state: MarksLabState,
    action: CombatAction
  ): MarksLabState;

  resolveTurnStart(
    state: MarksLabState
  ): MarksLabState;

  resolveTurnEnd(
    state: MarksLabState
  ): MarksLabState;
}
