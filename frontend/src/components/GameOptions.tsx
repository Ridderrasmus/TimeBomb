import type { RulesDraft, WireColor } from "../types/game";
import { EVOLUTION_EFFECTS } from "../utils/wireRules";

interface GameOptionsProps {
  rulesDraft: RulesDraft;
  disabled: boolean;
  requiredColorCount: number;
  selectedColorCount: number;
  allWireColors: WireColor[];
  onRulesDraftChange: (nextDraft: RulesDraft) => void;
  onToggleSelectedBombColor: (color: WireColor) => void;
}

export function GameOptions({
  rulesDraft,
  disabled,
  requiredColorCount,
  selectedColorCount,
  allWireColors,
  onRulesDraftChange,
  onToggleSelectedBombColor,
}: GameOptionsProps) {
  return (
    <div className="game-options">
      <div className="mode-tabs variant-tabs" role="group" aria-label="Rules">
        {(["Standard", "Evolution"] as const).map((variant) => (
          <button
            key={variant}
            type="button"
            aria-pressed={rulesDraft.variant === variant}
            disabled={disabled}
            onClick={() => onRulesDraftChange({ ...rulesDraft, variant })}
          >
            {variant}
          </button>
        ))}
      </div>
      {rulesDraft.variant === "Evolution" && (
        <p>Every colour has its own effect, and defusers protect colours.</p>
      )}
      <label className="check-row">
        <input
          type="checkbox"
          checked={rulesDraft.randomizeCardColors}
          onChange={(event) =>
            onRulesDraftChange({ ...rulesDraft, randomizeCardColors: event.target.checked })
          }
          disabled={disabled}
        />
        Random wire colours
      </label>

      {!rulesDraft.randomizeCardColors && (
        <>
          <p>
            Pick {requiredColorCount} colours, one per player. {selectedColorCount} picked.
          </p>
          <div className="color-choices">
            {allWireColors.map((color) => {
              const isSelected = (rulesDraft.selectedBombColors ?? []).includes(color);
              return (
                <button
                  key={color}
                  type="button"
                  className={`wire-${color.toLowerCase()}`}
                  aria-pressed={isSelected}
                  disabled={disabled || (!isSelected && selectedColorCount >= requiredColorCount)}
                  onClick={() => onToggleSelectedBombColor(color)}
                >
                  {color}
                  {rulesDraft.variant === "Evolution" && <small>{EVOLUTION_EFFECTS[color]}</small>}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
