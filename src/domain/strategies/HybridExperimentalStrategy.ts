import type { MarksLabState, CombatAction, MarkRulesetStrategy } from "../marks/types";

/**
 * HybridExperimentalStrategy — combines recipes, emergent states, and Detonate/Absorb.
 * Tests whether the full combination creates the best overall feel.
 *
 * All config toggles can be independently enabled here:
 * - recipeCombosEnabled: recipe combos fire at turn end
 * - emergentThresholdsEnabled: emergent state effects fire at turn end
 * - enemyReactionsEnabled: enemies react to their own marks
 * - detonateRemovesAll: detonate clears ALL marks on target
 * - absorbEnabled: absorb converts marks → SP
 * - duplicateMarksExtendDuration: stacking same mark extends duration
 * - marksDecayEachTurn: decay all marks by 1 at turn end
 */
export const HybridExperimentalStrategy: MarkRulesetStrategy = {
  id: "hybrid_experimental",
  label: "Hybrid Experimental",
  description: "Some recipes, emergent states, Detonate/Absorb tension, enemy reactions.",

  resolveTurnEnd(state: MarksLabState): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;

    // Recipe combos
    if (newState.config.recipeCombosEnabled) {
      for (const enemy of newState.enemies) {
        if (enemy.hp <= 0) continue;
        const types = enemy.marks.map((m) => m.type);
        if (types.includes("lunar") && types.includes("psy")) {
          const lunarS = enemy.marks.find((m) => m.type === "lunar")?.stacks ?? 0;
          const psyS = enemy.marks.find((m) => m.type === "psy")?.stacks ?? 0;
          const dmg = (lunarS + psyS) * 14;
          enemy.hp -= dmg;
          newState.metrics.totalDamage += dmg;
          newState.metrics.combosTriggered += 1;
          newState.log.push(`[HYBRID] Dream Fracture on ${enemy.name} for ${dmg}.`);
          enemy.marks = enemy.marks.filter((m) => m.type !== "lunar" && m.type !== "psy");
        }
      }
    }

    // Emergent thresholds
    if (newState.config.emergentThresholdsEnabled) {
      for (const enemy of newState.enemies) {
        if (enemy.hp <= 0) continue;
        const psyTotal = enemy.marks.filter((m) => m.type === "psy").reduce((s, m) => s + m.stacks, 0);
        if (psyTotal >= 3) {
          const dmg = psyTotal * 7;
          enemy.hp -= dmg;
          newState.metrics.totalDamage += dmg;
          newState.log.push(`[HYBRID] Instability triggered on ${enemy.name} for ${dmg}.`);
        }
      }
    }

    // Enemy reactions
    if (newState.config.enemyReactionsEnabled) {
      for (const enemy of newState.enemies) {
        if (enemy.hp <= 0) continue;
        const solarTotal = enemy.marks.filter((m) => m.type === "solar").reduce((s, m) => s + m.stacks, 0);
        if (solarTotal >= 1) {
          const heal = solarTotal * 4;
          enemy.hp = Math.min(enemy.hp + heal, enemy.maxHp);
          enemy.marks = enemy.marks.filter((m) => m.type !== "solar");
          newState.log.push(`[HYBRID] ${enemy.name} absorbed Solar for ${heal} HP.`);
        }
      }
    }

    // Decay
    if (newState.config.marksDecayEachTurn) {
      for (const enemy of newState.enemies) {
        for (const mark of enemy.marks) {
          mark.stacks = Math.max(0, mark.stacks - 1);
        }
        enemy.marks = enemy.marks.filter((m) => m.stacks > 0);
      }
    }

    return newState;
  },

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
        let totalDamage = 0;
        for (const mark of target.marks) {
          totalDamage += mark.stacks * 18 * mark.intensity;
        }
        target.hp -= totalDamage;
        newState.metrics.detonations += 1;
        newState.metrics.totalDamage += totalDamage;
        newState.log.push(
          `${actor.name} detonated ALL marks on ${target.name} for ${totalDamage} damage.`
        );
        target.marks = [];
      } else {
        const mark = target.marks[0];
        const damage = mark.stacks * 18 * mark.intensity;
        target.hp -= damage;
        newState.metrics.detonations += 1;
        newState.metrics.totalDamage += damage;
        newState.log.push(`${actor.name} detonated ${mark.type} for ${damage} damage.`);
        target.marks = target.marks.filter((m) => m.type !== mark.type);
      }
    }

    if (action.type === "absorb" && target.marks.length > 0 && newState.config.absorbEnabled) {
      const mark = target.marks[0];
      const resourceGain = mark.stacks * 4;
      actor.sp = Math.min(actor.maxSp, actor.sp + resourceGain);
      newState.metrics.absorptions += 1;
      newState.metrics.totalResourceGained += resourceGain;
      newState.log.push(`${actor.name} absorbed ${mark.type} for ${resourceGain} SP.`);
      target.marks = target.marks.filter((m) => m.type !== mark.type);
    }

    return newState;
  },

  resolveTurnStart(state: MarksLabState): MarksLabState {
    return state;
  },
};
