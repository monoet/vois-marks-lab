import type { MarkType } from "./types";

export interface MarkDefinition {
  type: MarkType;
  label: string;
  properties: string[];
  color: string;
}

export const MARKS: Record<MarkType, MarkDefinition> = {
  lunar: {
    type: "lunar",
    label: "Lunar",
    properties: ["delay", "memory", "echo"],
    color: "#7eb8da",
  },
  solar: {
    type: "solar",
    label: "Solar",
    properties: ["pressure", "exposure", "burn"],
    color: "#f5c842",
  },
  psy: {
    type: "psy",
    label: "Psy",
    properties: ["instability", "confusion", "fracture"],
    color: "#c47eb8",
  },
  white_vein: {
    type: "white_vein",
    label: "White Vein",
    properties: ["cleanse", "resonance", "purification"],
    color: "#e8e8e8",
  },
  forge: {
    type: "forge",
    label: "Forge",
    properties: ["conversion", "hardening", "shaping"],
    color: "#c87f3f",
  },
  nova: {
    type: "nova",
    label: "Nova",
    properties: ["overload", "burst", "collapse"],
    color: "#ff6b4a",
  },
};
