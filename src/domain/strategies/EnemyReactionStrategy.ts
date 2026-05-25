import type { MarksLabState, CombatAction, MarkRulesetStrategy } from "../marks/types";

/**
 * EnemyReactionStrategy — enemies react to marks rather than being passive targets.
 * Tests whether enemy design integration with Marks creates tactical depth.
 *
 * enemyReactionsEnabled: if false, enemies never react (no-op pass-through).
 * duplicateMarksExtendDuration: stacking same mark extends instead of resetting.
 */
export const EnemyReactionStrategy: MarkRulesetStrategy = {
  id: "enemy_reaction",
  label: "Enemy Reaction",
  description: "Enemies react to marks. Psy makes them unstable. Solar gets absorbed. Lunar@3 = fracture.",

  resolveTurnEnd(state: MarksLabState): MarksLabState {
    const newState = JSON.parse(JSON.stringify(state)) as MarksLabState;

    if (!newState.config.enemyReactionsEnabled) return newState;

    for (const enemy of newState.enemies) {
      if (enemy.hp <= 0) continue;

      const psyStacks = enemy.marks.filter((m) => m.type === "psy").reduce((s, m) => s + m.stacks, 0);
      const solarStacks = enemy.marks.filter((m) => m.type === "solar").reduce((s, m) => s + m.stacks, 0);
      const lunarStacks = enemy.marks.filter((m) => m.type === "lunar").reduce((s, m) => s + m.stacks, 0);

      // Enemy absorbs Solar for health
      if (solarStacks >= 1) {
        const heal = solarStacks * 5;
        enemy.hp = Math.min(enemy.hp + heal, enemy.maxHp);
        enemy.marks = enemy.marks.filter((m) => m.type !== "solar");
        newState.log.push(`[REACTION] ${enemy.name} absorbed Solar for ${heal} HP.`);
      }

      // Enemy becomes unstable with Psy
      if (psyStacks >= 2) {
        const dmg = psyStacks * 8;
        enemy.hp -= dmg;
        newState.metrics.totalDamage += dmg;
        newState.metrics.combosTriggered += 1;
        newState.log.push(`[REACTION] ${enemy.name} became unstable (Psy ${psyStacks}) for ${dmg} self-damage.`);
      }

      // Enemy fractures at 3+ Lunar
      if (lunarStacks >= 3) {
        const dmg = lunarStacks * 15;
        enemy.hp -= dmg;
        newState.metrics.totalDamage += dmg;
        newState.metrics.combosTriggered += 1;
        enemy.marks = enemy.marks.filter((m) => m.type !== "lunar");
        newState.log.push(`[REACTION] ${enemy.name} fractured (Lunar ${lunarStacks}) for ${dmg} damage.`);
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

    return newState;
  },

  resolveTurnStart(state: MarksLabState): MarksLabState {
    return state;
  },
};
