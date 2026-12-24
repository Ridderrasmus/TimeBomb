import { useState } from "react";

import type { PlayerSummary, RulesDraft, WireColor } from "../types/game";
import { copyText } from "../utils/device";
import { describePlayersNeeded, describeStartBlocker } from "../utils/lobbyStatus";
import { GameOptions } from "./GameOptions";
import { RulesSheet } from "./RulesSheet";

export interface LobbyScreenProps {
  lobbyCode: string;
  players: PlayerSummary[];
  currentPlayerId: string;
  creatorId: string;
  isScreenHosted: boolean;
  rulesDraft: RulesDraft | null;
  isCreator: boolean;
  canRunGame: boolean;
  busy: boolean;
  hubReady: boolean;
  requiredColorCount: number;
  selectedColorCount: number;
  allWireColors: WireColor[];
  onRulesDraftChange: (nextDraft: RulesDraft) => void;
  onToggleSelectedBombColor: (color: WireColor) => void;
  onKickPlayer: (playerId: string) => void;
  onStartGame: () => void;
  onLeaveLobby: () => void;
  showDebugSpawnButton?: boolean;
  onDebugSpawnPlayers?: () => void;
  error?: string | null;
}

export function LobbyScreen({
  lobbyCode,
  players,
  currentPlayerId,
  creatorId,
  isScreenHosted,
  rulesDraft,
  isCreator,
  canRunGame,
  busy,
  hubReady,
  requiredColorCount,
  selectedColorCount,
  allWireColors,
  onRulesDraftChange,
  onToggleSelectedBombColor,
  onKickPlayer,
  onStartGame,
  onLeaveLobby,
  showDebugSpawnButton,
  onDebugSpawnPlayers,
  error,
}: LobbyScreenProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const starterId = isScreenHosted ? players[0]?.id : creatorId;
  const starterName = players.find((player) => player.id === starterId)?.name ?? "the host";
  const playersNeeded = describePlayersNeeded(players.length);
  const startBlocker = describeStartBlocker(players.length, rulesDraft);

  const copyInviteLink = async () => {
    const inviteUrl = new URL(window.location.origin);
    inviteUrl.searchParams.set("join", lobbyCode);

    try {
      await copyText(inviteUrl.toString());
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    window.setTimeout(() => setCopyState("idle"), 1800);
  };

  return (
    <main className="lobby" aria-label="Lobby">
      <header className="lobby-header">
        <h1>You're in</h1>
        <p>
          Code <strong className="code">{lobbyCode}</strong>
        </p>
      </header>

      <ul className="seat-list">
        {players.map((player) => (
          <li key={player.id} className="seat">
            <span className="seat-name">
              {player.name}
              {player.id === currentPlayerId && " (you)"}
            </span>
            {isCreator && player.id !== currentPlayerId && (
              <button
                type="button"
                className="button button-quiet"
                disabled={busy}
                onClick={() => onKickPlayer(player.id)}
                aria-label={`Remove ${player.name}`}
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      {isCreator && rulesDraft && (
        <GameOptions
          rulesDraft={rulesDraft}
          disabled={busy}
          requiredColorCount={requiredColorCount}
          selectedColorCount={selectedColorCount}
          allWireColors={allWireColors}
          onRulesDraftChange={onRulesDraftChange}
          onToggleSelectedBombColor={onToggleSelectedBombColor}
        />
      )}

      {!hubReady && (
        <p className="notice" role="status">
          Connecting…
        </p>
      )}
      {error && (
        <p className="notice is-error" role="alert">
          {error}
        </p>
      )}

      <footer className="lobby-actions">
        {canRunGame ? (
          <button
            type="button"
            className="button button-primary"
            onClick={onStartGame}
            disabled={busy || !hubReady || startBlocker !== null}
          >
            {startBlocker ?? `Start with ${players.length} players`}
          </button>
        ) : (
          <p className="stage-hint">{playersNeeded ?? `Waiting for ${starterName} to start`}</p>
        )}
        <div className="button-row">
          <button type="button" className="button" onClick={() => setIsRulesOpen(true)}>
            Rules
          </button>
          {!isScreenHosted && (
            <button type="button" className="button" onClick={() => void copyInviteLink()}>
              {copyState === "copied"
                ? "Link copied"
                : copyState === "failed"
                  ? "Copy failed"
                  : "Copy invite link"}
            </button>
          )}
          <button type="button" className="button" onClick={onLeaveLobby} disabled={busy}>
            Leave
          </button>
        </div>
        {showDebugSpawnButton && (
          <button type="button" className="button" onClick={onDebugSpawnPlayers} disabled={busy}>
            Add debug players
          </button>
        )}
      </footer>

      {isRulesOpen && (
        <RulesSheet
          variant={rulesDraft?.variant ?? "Standard"}
          onClose={() => setIsRulesOpen(false)}
        />
      )}
    </main>
  );
}
