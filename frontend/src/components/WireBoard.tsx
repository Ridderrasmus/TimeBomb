import type { GameVariant, RevealedWire, WireColor } from "../types/game";
import { getDetonationCount } from "../utils/wireRules";

interface WireBoardProps {
  colors: WireColor[];
  shownWires: RevealedWire[];
  defusedColors: WireColor[];
  defusersNeeded: number;
  variant: GameVariant;
}

/** The bomb: every colour is a wire running to a detonator, with one contact per wire found. */
export function WireBoard({
  colors,
  shownWires,
  defusedColors,
  defusersNeeded,
  variant,
}: WireBoardProps) {
  const lastCard = shownWires[shownWires.length - 1]?.card;
  const defusersFound = shownWires.filter((wire) => wire.card.kind === "Defuse").length;

  return (
    <section className="wire-board" aria-label="The bomb">
      <div
        className="defuser-row"
        role="img"
        aria-label={`${defusersFound} of ${defusersNeeded} defusers found`}
      >
        <span className="defuser-label">
          Defusers {defusersFound} of {defusersNeeded}
        </span>
        <span className="defuser-sockets">
          {Array.from({ length: defusersNeeded }, (_, index) => (
            <i key={index} className={index < defusersFound ? "is-found" : undefined} />
          ))}
        </span>
      </div>

      <ul className="wire-tracks">
        {colors.map((color) => {
          const limit = getDetonationCount(color, variant);
          const found = shownWires.filter(
            (wire) => wire.card.kind === "Bomb" && wire.card.color === color,
          ).length;
          const isDefused = defusedColors.includes(color);
          const isPinkPair =
            variant === "Evolution" && color === "Pink" && lastCard?.color === "Pink";
          const isCritical = isPinkPair || (!isDefused && found >= limit - 1);

          return (
            <li
              key={color}
              className={`wire-track wire-${color.toLowerCase()}${isCritical ? " is-critical" : ""}${isDefused ? " is-defused" : ""}`}
              role="img"
              aria-label={`${color}: ${found} of ${limit} found${isDefused ? ", defused" : ""}${isCritical ? ", the next one explodes" : ""}`}
            >
              <span className="wire-track-name">
                {color}
                {isDefused && <small>defused</small>}
              </span>
              <span className="wire-track-line">
                {Array.from({ length: limit }, (_, index) => (
                  <i
                    key={index}
                    className={`${index < found ? "is-found" : ""}${index === limit - 1 ? " is-detonator" : ""}`}
                  />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
