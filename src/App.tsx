import { useState, useCallback } from "react";
import type { MarksLabState, CombatAction, MarkType, MarkRulesetStrategy } from "./domain/marks/types";
import type { RulesetConfig } from "./domain/config/rulesetConfig";
import { createInitialState } from "./domain/combat/initialState";
import {
  SimpleMarksStrategy,
  DetonateAbsorbStrategy,
  RecipeComboStrategy,
  EmergentStateStrategy,
  EnemyReactionStrategy,
  HybridExperimentalStrategy,
} from "./domain/strategies";
import { MARKS } from "./domain/marks/definitions";
import { DEFAULT_CONFIG } from "./domain/config";
import strategyPresets from "./data/strategyPresets.json";
import "./App.css";

const STRATEGIES: Record<string, MarkRulesetStrategy> = {
  simple_marks: SimpleMarksStrategy,
  detonate_absorb: DetonateAbsorbStrategy,
  recipe_combo: RecipeComboStrategy,
  emergent_state: EmergentStateStrategy,
  enemy_reaction: EnemyReactionStrategy,
  hybrid_experimental: HybridExperimentalStrategy,
};

const ALL_MARK_TYPES: MarkType[] = ["lunar", "solar", "psy", "white_vein", "forge", "nova"];

const TOGGLE_LABELS: Record<keyof RulesetConfig, string> = {
  marksDecayEachTurn: "Marks decay each turn",
  duplicateMarksStack: "Duplicate marks stack",
  duplicateMarksExtendDuration: "Duplicate extends duration",
  detonateRemovesAll: "Detonate removes all marks",
  absorbEnabled: "Absorb enabled",
  enemyReactionsEnabled: "Enemy reactions enabled",
  recipeCombosEnabled: "Recipe combos enabled",
  emergentThresholdsEnabled: "Emergent thresholds enabled",
};

function App() {
  const [state, setState] = useState<MarksLabState>(() => createInitialState());
  const [selectedStrategy, setSelectedStrategy] = useState<string>("simple_marks");
  const [selectedActor, setSelectedActor] = useState<string>("lilia");
  const [selectedTarget, setSelectedTarget] = useState<string>("echo_wretch");

  const currentStrategy = STRATEGIES[selectedStrategy];

  const dispatch = useCallback(
    (action: CombatAction) => {
      setState((prev) => {
        let next = currentStrategy.applyAction(prev, action);
        next = currentStrategy.resolveTurnEnd(next);

        // Check for dead combatants
        next.enemies = next.enemies.filter((e) => e.hp > 0);
        next.party = next.party.filter((p) => p.hp > 0);

        // Advance turn if wait
        if (action.type === "wait") {
          next.turn += 1;
          next.log.push(`Turn ${next.turn} begins.`);
        }

        return next;
      });
    },
    [currentStrategy]
  );

  const handleApplyMark = (markType: MarkType) => {
    dispatch({
      type: "apply_mark",
      actorId: selectedActor,
      targetId: selectedTarget,
      markType,
    });
  };

  const handleDetonate = () => {
    dispatch({ type: "detonate", actorId: selectedActor, targetId: selectedTarget });
  };

  const handleAbsorb = () => {
    dispatch({ type: "absorb", actorId: selectedActor, targetId: selectedTarget });
  };

  const handleWait = () => {
    dispatch({ type: "wait", actorId: selectedActor });
  };

  const handleReset = () => {
    setState(createInitialState());
  };

  const handleExport = () => {
    const session = {
      sessionId: `local-${Date.now()}`,
      strategy: selectedStrategy,
      config: state.config,
      turn: state.turn,
      marksApplied: state.metrics.marksApplied,
      detonations: state.metrics.detonations,
      absorptions: state.metrics.absorptions,
      combosTriggered: state.metrics.combosTriggered,
      deadTurns: state.metrics.deadTurns,
      totalDamage: state.metrics.totalDamage,
      totalResourceGained: state.metrics.totalResourceGained,
      notes: [],
    };
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `marks-lab-${session.sessionId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleStrategyChange = (id: string) => {
    setSelectedStrategy(id);
    setState(createInitialState());
  };

  const handleToggle = (key: keyof RulesetConfig) => {
    setState((prev) => ({
      ...prev,
      config: {
        ...prev.config,
        [key]: !prev.config[key],
      },
    }));
  };

  const liveState = state;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Marks Lab</h1>
        <span className="status-badge">EXPERIMENTAL_PROTOTYPE</span>
        <span className="turn-display">Turn {liveState.turn}</span>
      </header>

      <div className="main-grid">
        {/* Strategy selector */}
        <div className="panel strategy-panel">
          <h2>Ruleset</h2>
          <select
            value={selectedStrategy}
            onChange={(e) => handleStrategyChange(e.target.value)}
          >
            {strategyPresets.strategies.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <p className="strategy-desc">
            {strategyPresets.strategies.find((s) => s.id === selectedStrategy)?.description}
          </p>
        </div>

        {/* Toggle panel */}
        <div className="panel toggle-panel">
          <h2>Config Toggles</h2>
          <div className="toggle-list">
            {(Object.keys(TOGGLE_LABELS) as (keyof RulesetConfig)[]).map((key) => (
              <label key={key} className="toggle-row">
                <span className="toggle-label">{TOGGLE_LABELS[key]}</span>
                <button
                  className={`toggle-btn ${liveState.config[key] ? "on" : "off"}`}
                  onClick={() => handleToggle(key)}
                  type="button"
                >
                  {liveState.config[key] ? "ON" : "OFF"}
                </button>
              </label>
            ))}
          </div>
          <div className="toggle-actions">
            <button
              className="toggle-action-btn"
              onClick={() => setState((prev) => ({ ...prev, config: { ...DEFAULT_CONFIG } }))}
              type="button"
            >
              Reset to Defaults
            </button>
          </div>
          <div className="config-import">
            <textarea
              className="config-import-textarea"
              placeholder="Paste config JSON to import..."
              rows={3}
              onBlur={(e) => {
                const val = e.target.value.trim();
                if (!val) return;
                try {
                  const imported = JSON.parse(val) as Partial<RulesetConfig>;
                  setState((prev) => ({ ...prev, config: { ...prev.config, ...imported } }));
                  e.target.value = "";
                } catch {
                  alert("Invalid JSON.");
                }
              }}
            />
          </div>
        </div>

        {/* Party panel */}
        <div className="panel party-panel">
          <h2>Party</h2>
          {liveState.party.map((p) => (
            <div
              key={p.id}
              className={`combatant ${p.id === selectedActor ? "selected" : ""}`}
              onClick={() => setSelectedActor(p.id)}
            >
              <div className="combatant-name">{p.name}</div>
              <div className="combatant-hp">
                HP {p.hp}/{p.maxHp}
              </div>
              <div className="combatant-sp">
                SP {p.sp}/{p.maxSp}
              </div>
            </div>
          ))}
        </div>

        {/* Enemy panel */}
        <div className="panel enemy-panel">
          <h2>Enemies</h2>
          {liveState.enemies.map((e) => (
            <div
              key={e.id}
              className={`combatant enemy ${e.id === selectedTarget ? "selected" : ""}`}
              onClick={() => setSelectedTarget(e.id)}
            >
              <div className="combatant-name">{e.name}</div>
              <div className="combatant-hp">
                HP {e.hp}/{e.maxHp}
              </div>
              <div className="combatant-marks">
                {e.marks.length === 0 ? (
                  <span className="no-marks">—</span>
                ) : (
                  e.marks.map((m) => (
                    <span
                      key={m.type}
                      className="mark-badge"
                      style={{ backgroundColor: MARKS[m.type]?.color }}
                      title={`${m.type} x${m.stacks}`}
                    >
                      {m.type.slice(0, 3)}×{m.stacks}
                    </span>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Mark buttons */}
        <div className="panel marks-panel">
          <h2>Apply Mark</h2>
          <div className="mark-buttons">
            {ALL_MARK_TYPES.map((mt) => (
              <button
                key={mt}
                className="mark-btn"
                style={{ backgroundColor: MARKS[mt]?.color }}
                onClick={() => handleApplyMark(mt)}
                disabled={liveState.enemies.length === 0}
              >
                {MARKS[mt]?.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="panel actions-panel">
          <h2>Actions</h2>
          <div className="action-buttons">
            <button
              onClick={handleDetonate}
              disabled={liveState.enemies.length === 0}
            >
              Detonate
            </button>
            <button
              onClick={handleAbsorb}
              disabled={liveState.enemies.length === 0 || !liveState.config.absorbEnabled}
            >
              Absorb
            </button>
            <button onClick={handleWait}>Wait</button>
            <button onClick={handleReset} className="reset-btn">
              Reset
            </button>
          </div>
        </div>

        {/* Metrics */}
        <div className="panel metrics-panel">
          <h2>Metrics</h2>
          <div className="metrics-grid">
            <div className="metric">
              <span className="metric-value">{liveState.metrics.marksApplied}</span>
              <span className="metric-label">Marks Applied</span>
            </div>
            <div className="metric">
              <span className="metric-value">{liveState.metrics.detonations}</span>
              <span className="metric-label">Detonations</span>
            </div>
            <div className="metric">
              <span className="metric-value">{liveState.metrics.absorptions}</span>
              <span className="metric-label">Absorptions</span>
            </div>
            <div className="metric">
              <span className="metric-value">{liveState.metrics.combosTriggered}</span>
              <span className="metric-label">Combos</span>
            </div>
            <div className="metric">
              <span className="metric-value">{liveState.metrics.totalDamage}</span>
              <span className="metric-label">Total Damage</span>
            </div>
            <div className="metric">
              <span className="metric-value">{liveState.metrics.totalResourceGained}</span>
              <span className="metric-label">SP Gained</span>
            </div>
          </div>
        </div>

        {/* Combat log */}
        <div className="panel log-panel">
          <h2>Combat Log</h2>
          <div className="log">
            {liveState.log.map((entry, i) => (
              <div key={i} className="log-entry">
                {entry}
              </div>
            ))}
          </div>
        </div>
      </div>

      <footer className="app-footer">
        <button onClick={handleExport} className="export-btn">
          Export Playtest JSON
        </button>
        <span className="footer-note">
          EXPERIMENTAL — Not canon. Output does not represent final VOIS design.
        </span>
      </footer>
    </div>
  );
}

export default App;
