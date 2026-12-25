import type { GameOutcome, PlayerSummary, Team } from "../types/game";

export interface VictoryScreenProps {
  winner?: Team | null;
  outcomeReason: GameOutcome["reason"];
  myTeam?: Team | null;
  isScreen: boolean;
  players: PlayerSummary[];
  teams?: Record<string, Team> | null;
  canRunGame: boolean;
  hubReady: boolean;
  busy: boolean;
  error?: string | null;
  onPlayAgain: () => void;
  onReturnToLobby: () => void;
  onLeaveLobby: () => void;
}

const OUTCOME_COPY: Record<GameOutcome["reason"], string> = {
  None: "The game is over.",
  BombExploded: "The bomb went off.",
  DefuseObjectiveComplete: "Every defuser was found in time.",
  RoundLimitReached: "The clock struck midnight.",
};

export function VictoryScreen({
  winner,
  outcomeReason,
  myTeam,
  isScreen,
  players,
  teams,
  canRunGame,
  hubReady,
  busy,
  error,
  onPlayAgain,
  onReturnToLobby,
  onLeaveLobby,
}: VictoryScreenProps) {
  const title =
    isScreen || !myTeam || !winner
      ? winner
        ? `${winner} wins`
        : "Game over"
      : myTeam === winner
        ? "You won"
        : "You lost";

  return (
    <main
      className={`victory${isScreen ? " is-screen" : ""} is-${winner?.toLowerCase() ?? "none"}`}
      aria-label="Result"
    >
      <header aria-live="polite">
        <h1>{title}</h1>
        <p>{OUTCOME_COPY[outcomeReason]}</p>
      </header>

      {teams && (
        <ul className="role-reveal-list" aria-label="Who was who">
          {players.map((player) => (
            <li key={player.id} className={`is-${teams[player.id]?.toLowerCase()}`}>
              <strong>{player.name}</strong>
              <span>{teams[player.id]}</span>
            </li>
          ))}
        </ul>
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
            onClick={onPlayAgain}
            disabled={busy || !hubReady}
          >
            Play again
          </button>
        ) : (
          <p className="stage-hint">Waiting for the next game</p>
        )}
        <div className="button-row">
          {canRunGame && (
            <button
              type="button"
              className="button"
              onClick={onReturnToLobby}
              disabled={busy || !hubReady}
            >
              Back to lobby
            </button>
          )}
          <button type="button" className="button" onClick={onLeaveLobby} disabled={busy}>
            {isScreen ? "Close game" : "Leave"}
          </button>
        </div>
      </footer>
    </main>
  );
}
