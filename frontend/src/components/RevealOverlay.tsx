import { useEffect } from "react";

import type { RevealCue } from "../hooks/useRevealSequence";
import type { GameVariant, PlayerSummary } from "../types/game";
import { vibrate } from "../utils/device";
import { EVOLUTION_EFFECTS } from "../utils/wireRules";
import { WireCardFace } from "./WireCardFace";

interface RevealOverlayProps {
  cue: RevealCue;
  players: PlayerSummary[];
  /** Colour count including this wire. */
  colorCount: number;
  detonationCount: number;
  variant: GameVariant;
  currentPlayerId?: string;
  onDismiss?: () => void;
}

/** Must match the flip delay in game.css. */
const FLIP_DELAY_MS = 900;

export function RevealOverlay({
  cue,
  players,
  colorCount,
  detonationCount,
  variant,
  currentPlayerId,
  onDismiss,
}: RevealOverlayProps) {
  const { wire, isExplosion } = cue;
  const reactivatedColor = isExplosion ? wire.reactivatedColor : null;
  const card = reactivatedColor ? { kind: "Bomb" as const, color: reactivatedColor } : wire.card;
  const isDefuse = card.kind === "Defuse";
  const nameOf = (playerId: string) =>
    players.find((player) => player.id === playerId)?.name ?? "Someone";
  const cutter = wire.activePlayerId === currentPlayerId ? "You" : nameOf(wire.activePlayerId);
  const target =
    wire.revealedFromPlayerId === currentPlayerId
      ? "your wire"
      : `${nameOf(wire.revealedFromPlayerId)}'s wire`;

  useEffect(() => {
    if (!currentPlayerId) {
      return;
    }

    const timeoutId = window.setTimeout(
      () => vibrate(isExplosion ? [400, 80, 400, 80, 900] : isDefuse ? [30, 60, 30] : 90),
      FLIP_DELAY_MS,
    );
    return () => window.clearTimeout(timeoutId);
  }, [currentPlayerId, isDefuse, isExplosion]);

  return (
    <div
      className={`reveal-overlay${isExplosion ? " is-explosion" : ""}`}
      role="status"
      onClick={cue.isFinal ? undefined : onDismiss}
    >
      <p className="reveal-who">
        {reactivatedColor ? `${cutter} reactivated ${reactivatedColor}` : `${cutter} cut ${target}`}
      </p>
      <div className="reveal-card">
        <div className="reveal-card-inner">
          <div className="reveal-card-back" />
          <WireCardFace card={card} />
        </div>
      </div>
      <p className="reveal-result">
        {isExplosion
          ? "Boom"
          : isDefuse
            ? "Defuser found"
            : `${card.color} ${colorCount} of ${detonationCount}`}
      </p>
      {variant === "Evolution" && card.color && !isExplosion && (
        <p className="reveal-effect">{EVOLUTION_EFFECTS[card.color]}</p>
      )}
    </div>
  );
}
