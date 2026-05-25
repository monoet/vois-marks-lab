import type { MarksLabState } from "../marks/types";
import { DEFAULT_CONFIG } from "../config";

export function createInitialState(): MarksLabState {
  return {
    turn: 1,
    party: [
      {
        id: "lilia",
        name: "Lilia",
        hp: 100,
        maxHp: 100,
        sp: 20,
        maxSp: 30,
        marks: [],
        traits: ["arcane"],
      },
      {
        id: "ciro",
        name: "Ciro",
        hp: 90,
        maxHp: 90,
        sp: 25,
        maxSp: 25,
        marks: [],
        traits: ["combat"],
      },
    ],
    enemies: [
      {
        id: "echo_wretch",
        name: "Echo Wretch",
        hp: 80,
        maxHp: 80,
        sp: 0,
        maxSp: 0,
        marks: [],
        traits: ["shadow"],
      },
      {
        id: "hollow_knight",
        name: "Hollow Knight",
        hp: 120,
        maxHp: 120,
        sp: 0,
        maxSp: 0,
        marks: [],
        traits: ["armored"],
      },
    ],
    log: ["Turn 1 — Battle begins."],
    metrics: {
      marksApplied: 0,
      detonations: 0,
      absorptions: 0,
      combosTriggered: 0,
      deadTurns: 0,
      totalDamage: 0,
      totalResourceGained: 0,
    },
    config: { ...DEFAULT_CONFIG },
  };
}
