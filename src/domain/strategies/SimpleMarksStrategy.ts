import type { MarksLabState, CombatAction, MarkRulesetStrategy } from "../marks/types";

/**
 * SimpleMarksStrategy — baseline control group.
 * Apply mark → Detonate → Damage → Remove.
 * Tests whether the core loop feels satisfying in isolation.
 */
export const SimpleMarksStrategy: MarkRulesetStrategy = {
  id: "simple_marks",
  label: "Simple Marks",
  description: "Baseline. Apply mark, detonate, do damage, remove mark.",

  applyAction(state: MarksLabState, action: CombatAction): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;
    const actor = newState.party.find((c) => c.id === action.actorId);
    const target = newState.enemies.find((c) => c.id === action.targetId);

    if (!actor || !target || !action.markType) return newState;

    if (action.type === "apply_mark") {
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
        target.marks.push({
          type: action.markType,
          stacks: 1,
          duration: 3,
          intensity: 1,
          sourceId: actor.id,
        });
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
    if (!state.config.marksDecayEachTurn) return state;
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;
    for (const enemy of newState.enemies) {
      for (const mark of enemy.marks) {
        mark.stacks = Math.max(0, mark.stacks - 1);
      }
      enemy.marks = enemy.marks.filter((m) => m.stacks > 0);
    }
    return newState;
  },
};
