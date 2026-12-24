import type { PlayerSummary, RevealedWire } from "../types/game";
import { describeWire } from "./WireCardFace";

interface CutHistoryProps {
  wires: RevealedWire[];
  players: PlayerSummary[];
}

export function CutHistory({ wires, players }: CutHistoryProps) {
  const nameOf = (playerId: string) =>
    players.find((player) => player.id === playerId)?.name ?? "Someone";

  if (wires.length === 0) {
    return <p>No wires have been cut yet.</p>;
  }

  return (
    <ol className="cut-history">
      {wires
        .slice()
        .reverse()
        .map((wire) => (
          <li
            key={`${wire.round}-${wire.turn}`}
            className={
              wire.card.kind === "Defuse"
                ? "wire-defuse"
                : `wire-${wire.card.color?.toLowerCase()}`
            }
          >
            <span className="cut-history-swatch" aria-hidden="true" />
            <span>
              <strong>{describeWire(wire.card)}</strong>
              <br />
              {nameOf(wire.activePlayerId)} cut {nameOf(wire.revealedFromPlayerId)}, round{" "}
              {wire.round}
              {wire.effect && (
                <>
                  <br />
                  {wire.effect}
                </>
              )}
            </span>
          </li>
        ))}
    </ol>
  );
}
