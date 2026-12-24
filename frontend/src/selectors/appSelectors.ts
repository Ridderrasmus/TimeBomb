import type { ActiveGameUiProps } from "../components/ActiveGameUi";
import type { BigScreenGameProps } from "../components/BigScreenGame";
import type { LobbyScreenProps } from "../components/LobbyScreen";
import type { VictoryScreenProps } from "../components/VictoryScreen";
import type { GameActions } from "../hooks/useGameActions";
import type { LobbySession } from "../hooks/useLobbySession";
import { ALL_WIRE_COLORS } from "../types/game";
import type { ActiveGameState, RevealedWire } from "../types/game";

export const selectLobbyScreenProps = (
  session: LobbySession,
  actions: GameActions,
  isDevMode: boolean,
): LobbyScreenProps => ({
  lobbyCode: session.currentLobby?.lobbyCode ?? "",
  players: session.displayedPlayers,
  currentPlayerId: session.playerId,
  creatorId: (session.activeLobby ?? session.currentLobby)?.createdByPlayerId ?? "",
  isScreenHosted: !!(session.activeLobby ?? session.currentLobby)?.isScreenHosted,
  rulesDraft: session.rulesDraft,
  isCreator: session.isCreator,
  canRunGame: session.canRunGame,
  busy: session.busy,
  hubReady: session.hubReady,
  requiredColorCount: session.requiredColorCount,
  selectedColorCount: session.selectedColorCount,
  allWireColors: ALL_WIRE_COLORS,
  onRulesDraftChange: (nextDraft) => {
    session.setRulesDraft(nextDraft);
    void actions.saveRules(nextDraft);
  },
  onToggleSelectedBombColor: actions.toggleSelectedBombColor,
  onKickPlayer: (playerId) => void actions.kickPlayer(playerId),
  onStartGame: () => void actions.startGame(),
  onLeaveLobby: () => void actions.leaveLobby(),
  showDebugSpawnButton: isDevMode && session.isCreator,
  onDebugSpawnPlayers: () => void actions.spawnDebugPlayers(),
  error: session.error,
});

export const selectActiveGameUiProps = (
  session: LobbySession,
  actions: GameActions,
  game: ActiveGameState,
  shownWires: RevealedWire[],
  isRevealing: boolean,
): ActiveGameUiProps => ({
  players: session.displayedPlayers,
  currentPlayerId: session.playerId,
  game,
  shownWires,
  isRevealing,
  rules: session.activeLobby?.rules ?? { variant: game.variant, randomizeCardColors: true },
  myTeam: session.privateState?.team ?? null,
  isMyTurn: session.isMyTurn,
  activePlayerName: session.activeTurnPlayerName,
  canReveal: session.canReveal,
  busy: session.busy,
  hubReady: session.hubReady,
  visibleHand: session.visibleHand,
  isReadyForRound: session.isReadyForRound,
  cuttablePlayerIds: session.cuttablePlayerIds,
  pendingDecision: session.pendingDecision,
  isPendingDecisionRequester: session.isPendingDecisionRequester,
  pendingDecisionRequesterName: session.pendingDecisionRequesterName,
  error: session.error,
  onResolvePendingDecision: (color) => void actions.resolvePendingDecision(color),
  onRevealWire: (targetPlayerId) => void actions.revealWire(targetPlayerId),
  onMarkRoundReady: () => void actions.markRoundReady(),
  onLeaveLobby: () => void actions.leaveLobby(),
});

export const selectBigScreenGameProps = (
  session: LobbySession,
  actions: GameActions,
  game: ActiveGameState,
  shownWires: RevealedWire[],
): BigScreenGameProps => ({
  lobbyCode: session.currentLobby?.lobbyCode ?? "",
  players: session.displayedPlayers,
  game,
  shownWires,
  activePlayerName: session.activeTurnPlayerName,
  pendingDecision: session.pendingDecision,
  pendingDecisionRequesterName: session.pendingDecisionRequesterName,
  hubReady: session.hubReady,
  onCloseGame: () => void actions.leaveLobby(),
});

export const selectVictoryScreenProps = (
  session: LobbySession,
  actions: GameActions,
  game: ActiveGameState,
): VictoryScreenProps => ({
  winner: game.outcome.winner,
  outcomeReason: game.outcome.reason,
  myTeam: session.privateState?.team ?? null,
  isScreen: session.isScreen,
  players: session.displayedPlayers,
  teams: game.revealedTeams,
  canRunGame: session.canRunGame,
  hubReady: session.hubReady,
  busy: session.busy,
  error: session.error,
  onPlayAgain: () => void actions.startGame(),
  onReturnToLobby: () => void actions.returnToLobby(),
  onLeaveLobby: () => void actions.leaveLobby(),
});
