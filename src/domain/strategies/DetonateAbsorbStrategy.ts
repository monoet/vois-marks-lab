import type { MarksLabState, CombatAction, MarkRulesetStrategy } from "../marks/types";

/**
 * DetonateAbsorbStrategy — tests Detonate vs Absorb tension.
 * Detonate = immediate damage.
 * Absorb = resource/buff, mark consumed.
 *
 * Config-driven toggles:
 * - detonateRemovesAll: detonate clears ALL marks on target
 * - absorbEnabled: absorb action works
 */
export const DetonateAbsorbStrategy: MarkRulesetStrategy = {
  id: "detonate_absorb",
  label: "Detonate / Absorb",
  description: "Detonate = immediate damage. Absorb = resource/buff.",

  applyAction(state: MarksLabState, action: CombatAction): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;
    const actor = newState.party.find((c) => c.id === action.actorId);
    const target = newState.enemies.find((c) => c.id === action.targetId);

    if (!actor || !target) return newState;

    if (action.type === "apply_mark" && action.markType) {
      const existing = target.marks.find((m) => m.type === action.markType);
      if (existing) {
        if (newState.config.duplicateMarksStack) {
          // Branch: duplicateMarksStack = true  → stack, extend duration by +1 per stack
          existing.stacks += 1;
          existing.duration += 1;
        } else {
          // Branch: duplicateMarksStack = false → refresh duration
          // duplicateMarksExtendDuration = true  → extend by +1 on refresh
          // duplicateMarksExtendDuration = false → reset to 3 (baseline)
          existing.stacks += 1;
          existing.duration = newState.config.duplicateMarksExtendDuration
            ? existing.duration + 1
            : 3;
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

    if (action.type === "detonate" && target.marks.length > 0) {
      if (newState.config.detonateRemovesAll) {
        // Damage = sum of all marks
        let totalDamage = 0;
        for (const mark of target.marks) {
          totalDamage += mark.stacks * 20 * mark.intensity;
        }
        target.hp -= totalDamage;
        newState.metrics.totalDamage += totalDamage;
        newState.metrics.detonations += 1;
        newState.log.push(
          `${actor.name} detonated ALL marks on ${target.name} for ${totalDamage} damage.`
        );
        target.marks = [];
      } else {
        // Only detonate first mark type
        const mark = target.marks[0];
        const damage = mark.stacks * 20 * mark.intensity;
        target.hp -= damage;
        target.marks = target.marks.filter((m) => m.type !== mark.type);
        newState.metrics.detonations += 1;
        newState.metrics.totalDamage += damage;
        newState.log.push(
          `${actor.name} detonated ${mark.type} for ${damage} damage.`
        );
      }
    }

    if (action.type === "absorb" && target.marks.length > 0 && newState.config.absorbEnabled) {
      const mark = target.marks[0];
      const resourceGain = mark.stacks * 5;
      actor.sp = Math.min(actor.maxSp, actor.sp + resourceGain);
      target.marks = target.marks.filter((m) => m.type !== mark.type);
      newState.metrics.absorptions += 1;
      newState.metrics.totalResourceGained += resourceGain;
      newState.log.push(`${actor.name} absorbed ${mark.type} for ${resourceGain} SP.`);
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
