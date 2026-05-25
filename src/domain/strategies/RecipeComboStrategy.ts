import type { MarksLabState, CombatAction, MarkRulesetStrategy, MarkType } from "../marks/types";

function detectCombo(
  types: MarkType[],
  marks: { type: MarkType; stacks: number }[]
): { name: string; damage: number; consumed: MarkType[] } | null {
  const has = (t: MarkType) => types.includes(t);
  const stacks = (t: MarkType) => marks.find((m) => m.type === t)?.stacks ?? 0;

  if (has("lunar") && has("psy")) {
    return { name: "Dream Fracture", damage: (stacks("lunar") + stacks("psy")) * 15, consumed: ["lunar", "psy"] };
  }
  if (has("solar") && has("forge")) {
    return { name: "Burnout", damage: (stacks("solar") + stacks("forge")) * 12, consumed: ["solar", "forge"] };
  }
  if (has("white_vein") && has("lunar")) {
    return { name: "Echo Bloom", damage: stacks("white_vein") * stacks("lunar") * 10, consumed: ["white_vein", "lunar"] };
  }
  if (has("nova") && has("solar")) {
    return { name: "Overload", damage: stacks("nova") * stacks("solar") * 20, consumed: ["nova", "solar"] };
  }
  return null;
}

/**
 * RecipeComboStrategy — explicit mark combinations trigger special effects.
 * recipeCombosEnabled toggle: if false, combos never trigger.
 * emergentThresholdsEnabled: if true, emergent rules also fire alongside combos.
 * duplicateMarksExtendDuration: stacking same mark extends instead of resetting.
 */
export const RecipeComboStrategy: MarkRulesetStrategy = {
  id: "recipe_combo",
  label: "Recipe Combos",
  description: "Explicit combos. Lunar + Psy = Dream Fracture, Solar + Forge = Burnout.",

  applyAction(state: MarksLabState, action: CombatAction): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;
    const actor = newState.party.find((c) => c.id === action.actorId);
    const target = newState.enemies.find((c) => c.id === action.targetId);
    if (!actor || !target) return newState;

    if (action.type === "apply_mark" && action.markType) {
      const existing = target.marks.find((m) => m.type === action.markType);
      if (existing) {
        if (newState.config.duplicateMarksExtendDuration) {
          existing.stacks += 1;
          existing.duration += 1;
        } else {
          existing.stacks += 1;
          existing.duration = 3;
        }
      } else {
        target.marks.push({ type: action.markType, stacks: 1, duration: 3, intensity: 1, sourceId: actor.id });
      }
      newState.metrics.marksApplied += 1;
      newState.log.push(`${actor.name} applied ${action.markType} to ${target.name}.`);
    }
    return newState;
  },

  resolveTurnStart(state: MarksLabState): MarksLabState {
    return state;
  },

  resolveTurnEnd(state: MarksLabState): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;

    if (newState.config.recipeCombosEnabled) {
      for (const enemy of newState.enemies) {
        if (enemy.hp <= 0) continue;
        const combo = detectCombo(enemy.marks.map((m) => m.type), enemy.marks);
        if (combo) {
          enemy.hp -= combo.damage;
          newState.metrics.totalDamage += combo.damage;
          newState.metrics.combosTriggered += 1;
          newState.log.push(`[COMBO] ${combo.name} triggered on ${enemy.name} for ${combo.damage} damage!`);
          for (const consumed of combo.consumed) {
            enemy.marks = enemy.marks.filter((m) => m.type !== consumed);
          }
        }
      }
    }

    if (!state.config.marksDecayEachTurn) return newState;
    for (const enemy of newState.enemies) {
      for (const mark of enemy.marks) {
        mark.stacks = Math.max(0, mark.stacks - 1);
      }
      enemy.marks = enemy.marks.filter((m) => m.stacks > 0);
    }
    return newState;
  },
};
