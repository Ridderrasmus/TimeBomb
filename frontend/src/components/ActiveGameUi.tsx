import { useEffect, useState } from "react";

import type {
  ActiveGameState,
  PendingDecision,
  PlayerSummary,
  RevealedWire,
  RulesDraft,
  Team,
  WireCard,
  WireColor,
} from "../types/game";
import { vibrate } from "../utils/device";
import { CutHistory } from "./CutHistory";
import { HoldToReveal } from "./HoldToReveal";
import { RoleCard } from "./RoleCard";
import { RulesSheet } from "./RulesSheet";
import { Sheet } from "./Sheet";
import { WireBoard } from "./WireBoard";
import { WireCardFace } from "./WireCardFace";

export interface ActiveGameUiProps {
  players: PlayerSummary[];
  currentPlayerId: string;
  game: ActiveGameState;
  shownWires: RevealedWire[];
  isRevealing: boolean;
  rules: RulesDraft;
  myTeam?: Team | null;
  isMyTurn: boolean;
  activePlayerName: string;
  canReveal: boolean;
  busy: boolean;
  hubReady: boolean;
  visibleHand: WireCard[];
  isReadyForRound: boolean;
  cuttablePlayerIds: string[];
  pendingDecision: PendingDecision | null;
  isPendingDecisionRequester: boolean;
  pendingDecisionRequesterName: string;
  error?: string | null;
  onResolvePendingDecision: (color: WireColor) => void;
  onRevealWire: (targetPlayerId: string) => void;
  onMarkRoundReady: () => void;
  onLeaveLobby: () => void;
}

type OpenSheet = "menu" | "history" | "rules" | null;

/** One player's private controller, laid out to fit a phone screen without scrolling. */
export function ActiveGameUi({
  players,
  currentPlayerId,
  game,
  shownWires,
  isRevealing,
  rules,
  myTeam,
  isMyTurn,
  activePlayerName,
  canReveal,
  busy,
  hubReady,
  visibleHand,
  isReadyForRound,
  cuttablePlayerIds,
  pendingDecision,
  isPendingDecisionRequester,
  pendingDecisionRequesterName,
  error,
  onResolvePendingDecision,
  onRevealWire,
  onMarkRoundReady,
  onLeaveLobby,
}: ActiveGameUiProps) {
  const [openSheet, setOpenSheet] = useState<OpenSheet>(null);
  const [chosenTargetId, setChosenTargetId] = useState<string | null>(null);
  const [checkedRound, setCheckedRound] = useState<string | null>(null);

  const cutsLeft = game.roundTurnLimit - game.turnsTakenInRound;
  const roundKey = `${game.gameId}:${game.currentRound}`;
  const hasCheckedHand = checkedRound === roundKey;
  const isPreparation = game.isRoundPreparation;
  const isMyCut = isMyTurn && !isPreparation && !pendingDecision;
  const shouldAlert = isMyCut && !isRevealing;
  const chosenTarget = canReveal
    ? players.find(
        (player) => player.id === chosenTargetId && cuttablePlayerIds.includes(player.id),
      )
    : undefined;
  const forcedName =
    game.forcedTargetPlayerIdForNextTurn === currentPlayerId
      ? "you"
      : game.forcedTargetPlayerNameForNextTurn;
  const notReady = players.filter((player) => !game.readyPlayerIds.includes(player.id));

  useEffect(() => {
    if (shouldAlert) {
      vibrate([60, 60, 60]);
    }
  }, [shouldAlert]);

  const cutChosenTarget = () => {
    if (chosenTarget) {
      onRevealWire(chosenTarget.id);
      setChosenTargetId(null);
    }
  };

  return (
    <main className={`controller${shouldAlert ? " is-my-turn" : ""}`} aria-label="Game">
      <header className="controller-bar">
        <span>
          Round {game.currentRound} of {game.maxRounds}
        </span>
        <span>
          {isPreparation
            ? `${game.roundTurnLimit} cuts this round`
            : `${cutsLeft} ${cutsLeft === 1 ? "cut" : "cuts"} left`}
        </span>
        <button type="button" className="button button-quiet" onClick={() => setOpenSheet("menu")}>
          Menu
        </button>
      </header>

      <WireBoard
        colors={game.selectedBombColors ?? []}
        shownWires={shownWires}
        defusedColors={game.defusedColors}
        defusersNeeded={players.length}
        variant={game.variant}
      />

      {!hubReady && (
        <p className="notice" role="status">
          Connection lost. Reconnecting…
        </p>
      )}
      {error && (
        <p className="notice is-error" role="alert">
          {error}
        </p>
      )}

      {isPreparation ? (
        <section className="stage" aria-label="Check your wires">
          <h1>{isReadyForRound ? "Waiting for the others" : "Check your wires"}</h1>
          <HoldToReveal
            className="hand-reveal"
            label="Press and hold to look"
            onRevealed={() => setCheckedRound(roundKey)}
          >
            <span className="hand">
              {visibleHand.map((card, index) => (
                <WireCardFace key={index} card={card} />
              ))}
            </span>
            {myTeam && <RoleCard team={myTeam} />}
          </HoldToReveal>
          {isReadyForRound ? (
            <p className="stage-hint">
              Still checking: {notReady.map((player) => player.name).join(", ")}
            </p>
          ) : (
            <>
              <p className="stage-hint">
                Remember them. They get shuffled once everyone is ready.
              </p>
              <button
                type="button"
                className="button button-primary"
                disabled={busy || !hubReady || !hasCheckedHand}
                onClick={onMarkRoundReady}
              >
                Ready
              </button>
            </>
          )}
        </section>
      ) : pendingDecision ? (
        <section className="stage" aria-label="Choose a colour">
          <h1>
            {!isPendingDecisionRequester
              ? `${pendingDecisionRequesterName} is choosing a colour`
              : pendingDecision.type === "AssignDefuseColor"
                ? "Choose a colour to defuse"
                : "Choose a colour to reactivate"}
          </h1>
          {isPendingDecisionRequester && (
            <div className="target-list">
              {pendingDecision.availableColors.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={`target wire-${color.toLowerCase()}`}
                  disabled={busy || !hubReady}
                  onClick={() => onResolvePendingDecision(color)}
                >
                  <span className="target-name">{color}</span>
                  <span className="cut-history-swatch" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="stage" aria-label="Cut a wire">
          <h1>
            {forcedName
              ? `${isMyTurn ? "You" : activePlayerName} must cut ${forcedName}`
              : isMyTurn
                ? "Whose wire do you cut?"
                : `${activePlayerName} is choosing`}
          </h1>
          <div className="target-list">
            {players
              .filter((player) => player.id !== currentPlayerId)
              .map((player) => (
                <button
                  key={player.id}
                  type="button"
                  className="target"
                  aria-pressed={chosenTarget?.id === player.id}
                  disabled={!isMyTurn || !cuttablePlayerIds.includes(player.id)}
                  onClick={() => setChosenTargetId(player.id)}
                >
                  <span className="target-name">{player.name}</span>
                  <WireStubs count={player.remainingWireCount} />
                </button>
              ))}
          </div>
          {isMyTurn && (
            <button
              type="button"
              className="button button-primary"
              disabled={!chosenTarget || !hubReady || busy}
              onClick={cutChosenTarget}
            >
              {chosenTarget ? `Cut ${chosenTarget.name}'s wire` : "Pick a player"}
            </button>
          )}
        </section>
      )}

      {!isPreparation && myTeam && (
        <HoldToReveal className="role-reveal" label="Hold to see your role">
          <RoleCard team={myTeam} />
        </HoldToReveal>
      )}

      {openSheet === "menu" && (
        <Sheet title="Menu" onClose={() => setOpenSheet(null)}>
          <div className="menu-actions">
            <button type="button" className="button" onClick={() => setOpenSheet("history")}>
              Wires cut so far
            </button>
            <button type="button" className="button" onClick={() => setOpenSheet("rules")}>
              Rules
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Leave the game? The others can't finish it without you.")) {
                  onLeaveLobby();
                }
              }}
            >
              Leave game
            </button>
          </div>
        </Sheet>
      )}
      {openSheet === "history" && (
        <Sheet title="Wires cut so far" onClose={() => setOpenSheet(null)}>
          <CutHistory wires={shownWires} players={players} />
        </Sheet>
      )}
      {openSheet === "rules" && (
        <RulesSheet variant={rules.variant} onClose={() => setOpenSheet(null)} />
      )}
    </main>
  );
}

export function WireStubs({ count }: { count: number }) {
  return (
    <span className="wire-stubs" role="img" aria-label={`${count} wires left`}>
      {Array.from({ length: count }, (_, index) => (
        <i key={index} />
      ))}
    </span>
  );
}
