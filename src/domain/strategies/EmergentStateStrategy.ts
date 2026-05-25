import type { MarksLabState, CombatAction, MarkRulesetStrategy, MarkType } from "../marks/types";

function accumulateProperties(
  marks: { type: MarkType; stacks: number; intensity: number }[]
): Record<string, number> {
  const props: Record<string, number> = {
    delay: 0, memory: 0, echo: 0,
    pressure: 0, exposure: 0, burn: 0,
    instability: 0, confusion: 0, fracture: 0,
    cleanse: 0, resonance: 0, purification: 0,
    hardening: 0, overload: 0, burst: 0, collapse: 0,
  };
  for (const m of marks) {
    const mult = m.stacks * m.intensity;
    switch (m.type) {
      case "lunar":     props.delay += mult; props.memory += mult; props.echo += mult; break;
      case "solar":     props.pressure += mult; props.exposure += mult; props.burn += mult; break;
      case "psy":       props.instability += mult; props.confusion += mult; props.fracture += mult; break;
      case "white_vein": props.cleanse += mult; props.resonance += mult; props.purification += mult; break;
      case "forge":     props.pressure += Math.floor(mult / 2); props.hardening += mult; break;
      case "nova":      props.overload += mult; props.burst += mult; props.collapse += mult; break;
    }
  }
  return props;
}

/**
 * EmergentStateStrategy — marks have properties, not recipes.
 * emergentThresholdsEnabled: if false, emergent effects never trigger.
 * duplicateMarksExtendDuration: stacking same mark extends instead of resetting.
 */
export const EmergentStateStrategy: MarkRulesetStrategy = {
  id: "emergent_state",
  label: "Emergent States",
  description: "Properties accumulate. Effects emerge from thresholds, not recipes.",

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

    if (newState.config.emergentThresholdsEnabled) {
      for (const enemy of newState.enemies) {
        if (enemy.hp <= 0) continue;
        const props = accumulateProperties(enemy.marks);

        if (props.instability >= 3) {
          const dmg = props.instability * 18;
          enemy.hp -= dmg;
          newState.metrics.totalDamage += dmg;
          newState.metrics.combosTriggered += 1;
          newState.log.push(`[EMERGENT] Fracture on ${enemy.name} (instability ${props.instability}) for ${dmg} damage.`);
          for (const m of enemy.marks) {
            if (m.type === "psy") m.intensity = Math.max(0, m.intensity - 3);
          }
        }
        if (props.pressure >= 4) {
          const dmg = props.pressure * 12;
          enemy.hp -= dmg;
          newState.metrics.totalDamage += dmg;
          newState.log.push(`[EMERGENT] Burn on ${enemy.name} (pressure ${props.pressure}) for ${dmg} damage.`);
          for (const m of enemy.marks) {
            if (m.type === "solar") m.intensity = Math.max(0, m.intensity - 2);
          }
        }
        if (props.delay >= 2 && props.memory >= 2) {
          const dmg = (props.delay + props.memory) * 10;
          enemy.hp -= dmg;
          newState.metrics.totalDamage += dmg;
          newState.metrics.combosTriggered += 1;
          newState.log.push(`[EMERGENT] Echo Burst on ${enemy.name} for ${dmg} damage.`);
        }
        if (props.cleanse >= 1) {
          const removable = enemy.marks.filter((m) => m.type !== "white_vein");
          for (const m of removable.slice(0, props.cleanse)) {
            enemy.marks = enemy.marks.filter((x) => x.type !== m.type);
            newState.log.push(`[EMERGENT] Cleanse removed ${m.type} from ${enemy.name}.`);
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
