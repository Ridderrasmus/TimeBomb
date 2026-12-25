import type {
  ActiveGameState,
  PendingDecision,
  PlayerSummary,
  RevealedWire,
} from "../types/game";
import { WireStubs } from "./ActiveGameUi";
import { MidnightClock } from "./MidnightClock";
import { WireBoard } from "./WireBoard";

export interface BigScreenGameProps {
  lobbyCode: string;
  players: PlayerSummary[];
  game: ActiveGameState;
  shownWires: RevealedWire[];
  activePlayerName: string;
  pendingDecision: PendingDecision | null;
  pendingDecisionRequesterName: string;
  hubReady: boolean;
  onCloseGame: () => void;
}

/** The shared table. It only ever shows what everyone is allowed to know. */
export function BigScreenGame({
  lobbyCode,
  players,
  game,
  shownWires,
  activePlayerName,
  pendingDecision,
  pendingDecisionRequesterName,
  hubReady,
  onCloseGame,
}: BigScreenGameProps) {
  const cutsLeft = game.roundTurnLimit - game.turnsTakenInRound;

  return (
    <main className="big-game" aria-label="Game table">
      <header className="big-headline" aria-live="polite">
        <h1>
          {game.isRoundPreparation
            ? "Check the wires on your phone"
            : pendingDecision
              ? `${pendingDecisionRequesterName} is choosing a colour`
              : game.forcedTargetPlayerNameForNextTurn
                ? `${activePlayerName} must cut ${game.forcedTargetPlayerNameForNextTurn}`
                : `${activePlayerName} has the cutters`}
        </h1>
        {!hubReady && <p className="notice">Connection lost. Reconnecting…</p>}
      </header>

      <section className="big-clock" aria-label="Time left">
        <MidnightClock
          round={game.currentRound}
          maxRounds={game.maxRounds}
          cutsThisRound={game.turnsTakenInRound}
          cutsPerRound={game.roundTurnLimit}
        />
        <p>
          <strong>
            Round {game.currentRound} of {game.maxRounds}
          </strong>
          {cutsLeft} {cutsLeft === 1 ? "cut" : "cuts"} left
        </p>
      </section>

      <WireBoard
        colors={game.selectedBombColors ?? []}
        shownWires={shownWires}
        defusedColors={game.defusedColors}
        defusersNeeded={players.length}
        variant={game.variant}
      />

      <ul className="big-players" aria-label="Players">
        {players.map((player) => {
          const isActive = !game.isRoundPreparation && player.isActiveTurnPlayer;
          const isReady = game.isRoundPreparation && game.readyPlayerIds.includes(player.id);
          return (
            <li
              key={player.id}
              className={`${isActive ? "is-active" : ""}${isReady ? " is-ready" : ""}`}
            >
              <strong>{player.name}</strong>
              {game.isRoundPreparation ? (
                <span>{isReady ? "Ready" : "Checking"}</span>
              ) : (
                <WireStubs count={player.remainingWireCount} />
              )}
            </li>
          );
        })}
      </ul>

      <footer className="big-footer">
        <span>
          Dropped out? Rejoin with <strong className="code">{lobbyCode}</strong>
        </span>
        <button
          type="button"
          className="button button-quiet"
          onClick={() => {
            if (window.confirm("Close the game for everyone?")) {
              onCloseGame();
            }
          }}
        >
          Close game
        </button>
      </footer>
    </main>
  );
}
