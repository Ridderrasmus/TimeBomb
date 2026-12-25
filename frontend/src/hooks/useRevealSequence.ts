import { useCallback, useEffect, useState } from "react";

import type { ActiveGameState, RevealedWire } from "../types/game";

const REVEAL_MS = 3000;
const FINAL_REVEAL_MS = 4600;

export interface RevealCue {
  key: string;
  wire: RevealedWire;
  isFinal: boolean;
  isExplosion: boolean;
}

/**
 * Holds each newly cut wire on stage for a moment. The server moves on at once (next turn,
 * next round, or game over), so without this nobody would see the wire that ended the game.
 */
export function useRevealSequence(game: ActiveGameState | null) {
  const [seen, setSeen] = useState<{
    gameId: string;
    count: number;
    exploded: boolean;
  } | null>(null);
  const gameId = game?.gameId ?? null;
  const total = game?.revealedWires.length ?? 0;
  const hasExploded = game?.outcome.reason === "BombExploded";

  // Joining, reconnecting or starting over: treat everything so far as already seen.
  if (gameId !== null && (seen?.gameId !== gameId || seen.count > total)) {
    setSeen({ gameId, count: total, exploded: hasExploded });
  }

  // In Evolution, reactivating a colour can set off the bomb after its wire was already shown.
  const isPending =
    gameId !== null &&
    seen?.gameId === gameId &&
    (seen.count < total || (hasExploded && !seen.exploded));
  const wire = isPending && game ? game.revealedWires[total - 1] : null;
  const isFinal = !!game?.outcome.isComplete;
  const cue: RevealCue | null = wire
    ? {
        key: `${gameId}:${total}:${hasExploded}`,
        wire,
        isFinal,
        isExplosion: hasExploded,
      }
    : null;
  const cueKey = cue?.key ?? null;

  const dismiss = useCallback(() => {
    if (gameId !== null) {
      setSeen({ gameId, count: total, exploded: hasExploded });
    }
  }, [gameId, hasExploded, total]);

  useEffect(() => {
    if (!cueKey) {
      return;
    }

    const timeoutId = window.setTimeout(dismiss, isFinal ? FINAL_REVEAL_MS : REVEAL_MS);
    return () => window.clearTimeout(timeoutId);
  }, [cueKey, dismiss, isFinal]);

  return {
    cue,
    /** Wires already shown to this viewer, excluding the one on stage. */
    shownWires: game?.revealedWires.slice(0, cue ? total - 1 : total) ?? [],
    dismiss,
  };
}
