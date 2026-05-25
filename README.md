# VOIS Marks Lab

Standalone sandbox for testing Marks combinations and feel in the Vale of Iseris battle system.

**This is NOT the combat engine. This is NOT BattleV2. This is a point-and-click simulator.**

---

## What it does

Test how different Mark combinations interact — detonate, absorb, recipe combos, emergent states, enemy reactions. Point-and-click interface, no real combat.

## Stack

- Vite + React + TypeScript
- No external state management — local component state
- No canon connections

## Local dev

```bash
npm install
npm run dev
```

Opens at `http://localhost:5173`

## Build

```bash
npm run build
```

Output: `dist/`

## Deployment

- Vercel — Framework preset: Vite, Build command: `npm run build`, Output: `dist`

## Toggle panel

8 ON/OFF toggles control strategy behavior:
- duplicateMarksStack
- absorbEnabled
- recipeComboEnabled
- emergentStateEnabled
- enemyReactionEnabled
- marksDecayEachTurn
- duplicateMarksExtendDuration

Config can be exported/imported as JSON.

## Isolated from main VOIS

This repo has no access to ObsidianClaw, lore, canon, wiki, registry, Unity, or agent infrastructure. It exists only to test Marks feel.