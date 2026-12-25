import { useState } from "react";

import { ActiveGameUi } from "./components/ActiveGameUi";
import type { ActiveGameUiProps } from "./components/ActiveGameUi";
import { BigScreenGame } from "./components/BigScreenGame";
import { LobbyScreen } from "./components/LobbyScreen";
import { RevealOverlay } from "./components/RevealOverlay";
import { VictoryScreen } from "./components/VictoryScreen";
import { ALL_WIRE_COLORS } from "./types/game";
import type { ActiveGameState, RevealedWire, Team, WireCard } from "./types/game";

const noop = () => undefined;

const players = ["Alice", "Bob", "Charlie", "Diana", "Eve", "Bartholomew Jr"].map(
  (name, index) => ({
    id: `p${index + 1}`,
    name,
    remainingWireCount: 5 - (index % 3),
    isActiveTurnPlayer: index === 0,
  }),
);

const cards: WireCard[] = [
  { kind: "Bomb", color: "Red" },
  { kind: "Bomb", color: "Red" },
  { kind: "Defuse" },
  { kind: "Bomb", color: "Blue" },
  { kind: "Bomb", color: "Red" },
  { kind: "Defuse" },
  { kind: "Bomb", color: "Yellow" },
];

const wires: RevealedWire[] = cards.map((card, index) => ({
  round: 1 + Math.floor(index / 6),
  turn: 1 + (index % 6),
  activePlayerId: players[index % 6].id,
  revealedFromPlayerId: players[(index + 1) % 6].id,
  card,
}));

const game: ActiveGameState = {
  gameId: "gallery",
  variant: "Standard",
  currentRound: 2,
  roundTurnLimit: 6,
  turnsTakenInRound: 1,
  maxRounds: 4,
  activePlayerId: "p1",
  isRoundPreparation: false,
  readyPlayerIds: [],
  revealedDefuseWireCount: 2,
  defusedColors: [],
  selectedBombColors: ALL_WIRE_COLORS,
  revealedWires: wires,
  outcome: { winner: null, reason: "None", isComplete: false },
};

const teams: Record<string, Team> = Object.fromEntries(
  players.map((player, index) => [player.id, index % 3 === 1 ? "Moriarty" : "Sherlock"]),
);

const controller: ActiveGameUiProps = {
  players,
  currentPlayerId: "p1",
  game,
  shownWires: wires,
  isRevealing: false,
  rules: { variant: "Standard", randomizeCardColors: true },
  myTeam: "Sherlock",
  isMyTurn: true,
  activePlayerName: "Alice",
  canReveal: true,
  busy: false,
  hubReady: true,
  visibleHand: [],
  isReadyForRound: false,
  cuttablePlayerIds: players.slice(1).map((player) => player.id),
  pendingDecision: null,
  isPendingDecisionRequester: false,
  pendingDecisionRequesterName: "Alice",
  onResolvePendingDecision: noop,
  onRevealWire: noop,
  onMarkRoundReady: noop,
  onLeaveLobby: noop,
};

const victory = {
  players,
  teams,
  canRunGame: true,
  hubReady: true,
  busy: false,
  onPlayAgain: noop,
  onReturnToLobby: noop,
  onLeaveLobby: noop,
};

const revealOf = (card: WireCard, isExplosion = false) => (
  <RevealOverlay
    cue={{ key: "gallery", wire: { ...wires[0], card }, isFinal: isExplosion, isExplosion }}
    players={players}
    colorCount={isExplosion ? 4 : 2}
    detonationCount={4}
    variant="Evolution"
  />
);

const SCENES = {
  "Your turn": <ActiveGameUi {...controller} />,
  Waiting: (
    <ActiveGameUi
      {...controller}
      currentPlayerId="p2"
      isMyTurn={false}
      canReveal={false}
      hubReady={false}
    />
  ),
  "Check your wires": (
    <ActiveGameUi
      {...controller}
      game={{ ...game, isRoundPreparation: true, turnsTakenInRound: 0, readyPlayerIds: ["p2"] }}
      visibleHand={cards.slice(0, 5)}
    />
  ),
  "Evolution choice": (
    <ActiveGameUi
      {...controller}
      game={{ ...game, variant: "Evolution", defusedColors: ["Blue"] }}
      pendingDecision={{
        type: "AssignDefuseColor",
        requestedByPlayerId: "p1",
        availableColors: ["Red", "Orange"],
      }}
      isPendingDecisionRequester
    />
  ),
  "Big screen": (
    <BigScreenGame
      lobbyCode="ABC234"
      players={players}
      game={game}
      shownWires={wires}
      activePlayerName="Alice"
      pendingDecision={null}
      pendingDecisionRequesterName="Alice"
      hubReady
      onCloseGame={noop}
    />
  ),
  "Reveal: bomb wire": revealOf({ kind: "Bomb", color: "Pink" }),
  "Reveal: defuser": revealOf({ kind: "Defuse" }),
  "Reveal: explosion": revealOf({ kind: "Bomb", color: "Red" }, true),
  "Won on phone": (
    <VictoryScreen
      {...victory}
      winner="Sherlock"
      myTeam="Sherlock"
      outcomeReason="DefuseObjectiveComplete"
      isScreen={false}
    />
  ),
  "Result on big screen": (
    <VictoryScreen {...victory} winner="Moriarty" outcomeReason="RoundLimitReached" isScreen />
  ),
  Lobby: (
    <LobbyScreen
      lobbyCode="ABC234"
      players={players}
      currentPlayerId="p1"
      creatorId="p1"
      isScreenHosted={false}
      rulesDraft={{ variant: "Standard", randomizeCardColors: false, selectedBombColors: ["Red"] }}
      isCreator
      canRunGame
      busy={false}
      hubReady
      requiredColorCount={6}
      selectedColorCount={1}
      allWireColors={ALL_WIRE_COLORS}
      onRulesDraftChange={noop}
      onToggleSelectedBombColor={noop}
      onKickPlayer={noop}
      onStartGame={noop}
      onLeaveLobby={noop}
    />
  ),
};

type SceneName = keyof typeof SCENES;
const isSceneName = (name: string | null): name is SceneName => !!name && name in SCENES;

/** Open with ?mode=gallery, or go straight to one scene with ?mode=gallery&scene=Waiting. */
export function TestGallery() {
  const [scene, setScene] = useState<SceneName>(() => {
    const requested = new URLSearchParams(window.location.search).get("scene");
    return isSceneName(requested) ? requested : "Your turn";
  });

  return (
    <>
      {SCENES[scene]}
      <select
        aria-label="Gallery scene"
        value={scene}
        onChange={(event) => setScene(event.target.value as SceneName)}
        style={{ position: "fixed", right: 4, bottom: 4, zIndex: 20 }}
      >
        {Object.keys(SCENES).map((name) => (
          <option key={name}>{name}</option>
        ))}
      </select>
    </>
  );
}
