import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";

import { GameHubService } from "../services/gameHubService";
import { lobbyApi } from "../services/lobbyApi";
import { generateId } from "../utils/device";
import type {
  LobbyResponse,
  LobbyStateDto,
  PlayerPrivateStateDto,
  RulesDraft,
} from "../types/game";

const PLAYER_NAME_STORAGE_KEY = "timebomb.playerName";
const PLAYER_ID_STORAGE_KEY = "timebomb.playerId";
const ACTIVE_LOBBY_CODE_STORAGE_KEY = "timebomb.activeLobbyCode";
const isDevMode = import.meta.env.DEV;

export type LobbyMode = "create" | "join" | "screen";

const getJoinCodeFromUrl = () =>
  new URLSearchParams(window.location.search).get("join")?.trim().toUpperCase() || null;

const getInitialMode = (): LobbyMode =>
  !getJoinCodeFromUrl() && window.matchMedia("(min-width: 900px) and (pointer: fine)").matches
    ? "screen"
    : "join";

export interface LobbySession {
  playerName: string;
  setPlayerName: Dispatch<SetStateAction<string>>;
  playerId: string;
  setPlayerId: (playerId: string) => void;
  regeneratePlayerId: () => void;
  showGallery: boolean;
  mode: LobbyMode;
  setMode: Dispatch<SetStateAction<LobbyMode>>;
  lobbyCode: string;
  setLobbyCode: Dispatch<SetStateAction<string>>;
  busy: boolean;
  setBusy: Dispatch<SetStateAction<boolean>>;
  error: string | null;
  setError: Dispatch<SetStateAction<string | null>>;
  currentLobby: LobbyResponse | null;
  setCurrentLobby: Dispatch<SetStateAction<LobbyResponse | null>>;
  liveLobby: LobbyStateDto | null;
  setLiveLobby: Dispatch<SetStateAction<LobbyStateDto | null>>;
  privateState: PlayerPrivateStateDto | null;
  setPrivateState: Dispatch<SetStateAction<PlayerPrivateStateDto | null>>;
  rulesDraft: RulesDraft | null;
  setRulesDraft: Dispatch<SetStateAction<RulesDraft | null>>;
  hubReady: boolean;
  hubServiceRef: MutableRefObject<GameHubService | null>;
  refreshPrivateState: (targetLobbyCode: string) => Promise<void>;
  activeLobby: LobbyStateDto | null;
  displayedPlayers: LobbyStateDto["players"];
  isCreator: boolean;
  isScreen: boolean;
  canRunGame: boolean;
  activeGame: NonNullable<LobbyStateDto["game"]> | null;
  selectedColorCount: number;
  requiredColorCount: number;
  isMyTurn: boolean;
  pendingDecision: NonNullable<NonNullable<LobbyStateDto["game"]>["pendingDecision"]> | null;
  isReadyForRound: boolean;
  visibleHand: PlayerPrivateStateDto["visibleHand"];
  canReveal: boolean;
  cuttablePlayerIds: string[];
  activeTurnPlayerName: string;
  isPendingDecisionRequester: boolean;
  pendingDecisionRequesterName: string;
}

export function useLobbySession(): LobbySession {
  const [playerName, setPlayerName] = useState(
    () =>
      sessionStorage.getItem(PLAYER_NAME_STORAGE_KEY) ??
      localStorage.getItem(PLAYER_NAME_STORAGE_KEY) ??
      "",
  );
  const [playerId, setPlayerIdState] = useState(() => {
    const existing = sessionStorage.getItem(PLAYER_ID_STORAGE_KEY);
    if (existing) {
      return existing;
    }

    const generated = generateId();
    sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, generated);
    return generated;
  });
  const [showGallery, setShowGallery] = useState(false);
  const [mode, setMode] = useState<LobbyMode>(getInitialMode);
  const [lobbyCode, setLobbyCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentLobby, setCurrentLobby] = useState<LobbyResponse | null>(null);
  const [liveLobby, setLiveLobby] = useState<LobbyStateDto | null>(null);
  const [privateState, setPrivateState] =
    useState<PlayerPrivateStateDto | null>(null);
  const [rulesDraft, setRulesDraft] = useState<RulesDraft | null>(null);
  const [hubReady, setHubReady] = useState(false);
  const hubServiceRef = useRef<GameHubService | null>(null);
  const hasAttemptedAutoRejoinRef = useRef(false);

  const activeLobby = liveLobby;
  const displayedPlayers =
    activeLobby?.players ??
    currentLobby?.players.map((player) => ({
      ...player,
      remainingWireCount: 0,
      isActiveTurnPlayer: false,
    })) ??
    [];
  const isCreator =
    (activeLobby?.createdByPlayerId ?? currentLobby?.createdByPlayerId) === playerId;
  const isScreenHosted = !!(activeLobby ?? currentLobby)?.isScreenHosted;
  const isScreen = isScreenHosted && isCreator;
  const canRunGame = isCreator || (isScreenHosted && displayedPlayers[0]?.id === playerId);
  const activeGame = activeLobby?.game ?? null;
  const selectedColorCount = rulesDraft?.selectedBombColors?.length ?? 0;
  const requiredColorCount = Math.max(4, displayedPlayers.length);
  const isMyTurn = activeGame?.activePlayerId === playerId;
  const pendingDecision = activeGame?.pendingDecision ?? null;
  const isRoundPreparation = !!activeGame?.isRoundPreparation;
  const isReadyForRound = !!privateState?.isReadyForRound;
  const visibleHand = privateState?.visibleHand ?? [];
  const canReveal =
    activeLobby?.state === "InProgress" &&
    isMyTurn &&
    !isRoundPreparation &&
    !pendingDecision &&
    !busy;
  const cuttablePlayerIds =
    activeLobby?.state === "InProgress" &&
    activeGame &&
    !pendingDecision &&
    !isRoundPreparation
      ? displayedPlayers
          .filter(
            (player) => player.id !== playerId && player.remainingWireCount > 0,
          )
          .filter(
            (player) =>
              !activeGame.forcedTargetPlayerIdForNextTurn ||
              player.id === activeGame.forcedTargetPlayerIdForNextTurn,
          )
          .map((player) => player.id)
      : [];
  const activeTurnPlayerName = activeGame
    ? displayedPlayers.find((player) => player.id === activeGame.activePlayerId)
        ?.name ?? activeGame.activePlayerId
    : "Unknown player";
  const isPendingDecisionRequester =
    pendingDecision?.requestedByPlayerId === playerId;
  const pendingDecisionRequesterName = pendingDecision
    ? displayedPlayers.find(
        (player) => player.id === pendingDecision.requestedByPlayerId,
      )?.name ?? pendingDecision.requestedByPlayerId
    : "active player";
  const refreshPrivateState = useCallback(
    async (targetLobbyCode: string) => {
      const hubService = hubServiceRef.current;
      if (!hubService) {
        return;
      }

      try {
        const state = await hubService.requestPrivateState(targetLobbyCode, playerId);
        setPrivateState(state);
      } catch {
        // Keep what we have; it is refreshed again after reconnecting.
      }
    },
    [playerId],
  );

  const setPlayerId = useCallback((nextPlayerId: string) => {
    sessionStorage.setItem(PLAYER_ID_STORAGE_KEY, nextPlayerId);
    setPlayerIdState(nextPlayerId);
  }, []);

  const regeneratePlayerId = useCallback(() => {
    setPlayerId(generateId());
  }, [setPlayerId]);

  useEffect(() => {
    sessionStorage.setItem(PLAYER_NAME_STORAGE_KEY, playerName);
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, playerName);
  }, [playerName]);

  useEffect(() => {
    if (currentLobby?.lobbyCode) {
      sessionStorage.setItem(ACTIVE_LOBBY_CODE_STORAGE_KEY, currentLobby.lobbyCode);
    }
  }, [currentLobby?.lobbyCode]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinLobbyCode = getJoinCodeFromUrl();

    if (joinLobbyCode) {
      setMode("join");
      setLobbyCode(joinLobbyCode);
    }

    setShowGallery(isDevMode && params.get("mode") === "gallery");
  }, []);

  useEffect(() => {
    if (hasAttemptedAutoRejoinRef.current || currentLobby) {
      return;
    }

    hasAttemptedAutoRejoinRef.current = true;

    const savedLobbyCode = sessionStorage.getItem(ACTIVE_LOBBY_CODE_STORAGE_KEY)?.trim();
    const joinLobbyCode = getJoinCodeFromUrl();
    if (!savedLobbyCode || (joinLobbyCode && joinLobbyCode !== savedLobbyCode.toUpperCase())) {
      return;
    }

    setBusy(true);
    setError(null);

    void lobbyApi
      .joinLobby(savedLobbyCode, {
        // The shared screen has no player name.
        playerName: playerName.trim() || "Screen",
        playerId,
      })
      .then((lobby) => {
        setCurrentLobby(lobby);
      })
      .catch(() => {
        sessionStorage.removeItem(ACTIVE_LOBBY_CODE_STORAGE_KEY);
      })
      .finally(() => {
        setBusy(false);
      });
  }, [currentLobby, playerId, playerName]);

  useEffect(() => {
    if (!currentLobby) {
      setHubReady(false);
      setLiveLobby(null);
      setPrivateState(null);
      return;
    }

    const activeLobbyCode = currentLobby.lobbyCode;
    const hubService = new GameHubService();
    hubServiceRef.current = hubService;

    void hubService
      .connect(activeLobbyCode, {
        onLobbyStateUpdated: (state) => {
          const stillInLobby = state.players.some((player) => player.id === playerId);
          const isHostScreen = !!state.isScreenHosted && state.createdByPlayerId === playerId;
          if (!stillInLobby && !isHostScreen) {
            sessionStorage.removeItem(ACTIVE_LOBBY_CODE_STORAGE_KEY);
            setError("You were removed from the lobby.");
            setCurrentLobby(null);
            setLiveLobby(null);
            setPrivateState(null);
            setRulesDraft(null);
            return;
          }

          setLiveLobby(state);
          setError(null);
          if (!isHostScreen) {
            void refreshPrivateState(state.lobbyCode);
          }
        },
        onDisconnected: () => setHubReady(false),
        onConnected: () => setHubReady(true),
        onLobbyClosed: () => {
          sessionStorage.removeItem(ACTIVE_LOBBY_CODE_STORAGE_KEY);
          setError("This lobby was closed.");
          setCurrentLobby(null);
        },
      });

    const checkConnection = () => {
      if (document.visibilityState === "visible") {
        void hubService.ensureAlive(activeLobbyCode);
      }
    };
    document.addEventListener("visibilitychange", checkConnection);
    window.addEventListener("online", checkConnection);

    return () => {
      document.removeEventListener("visibilitychange", checkConnection);
      window.removeEventListener("online", checkConnection);
      setHubReady(false);
      setLiveLobby(null);
      setPrivateState(null);
      void hubService.disconnect();
      if (hubServiceRef.current === hubService) {
        hubServiceRef.current = null;
      }
    };
  }, [currentLobby?.lobbyCode, playerId, refreshPrivateState]);

  useEffect(() => {
    if (!activeLobby) {
      setRulesDraft(null);
      return;
    }

    setRulesDraft(activeLobby.rules);
  }, [
    activeLobby?.lobbyCode,
    activeLobby?.rules.variant,
    activeLobby?.rules.randomizeCardColors,
    activeLobby?.rules.selectedBombColors,
  ]);

  return {
    playerName,
    setPlayerName,
    playerId,
    setPlayerId,
    regeneratePlayerId,
    showGallery,
    mode,
    setMode,
    lobbyCode,
    setLobbyCode,
    busy,
    setBusy,
    error,
    setError,
    currentLobby,
    setCurrentLobby,
    liveLobby,
    setLiveLobby,
    privateState,
    setPrivateState,
    rulesDraft,
    setRulesDraft,
    hubReady,
    hubServiceRef,
    refreshPrivateState,
    activeLobby,
    displayedPlayers,
    isCreator,
    isScreen,
    canRunGame,
    activeGame,
    selectedColorCount,
    requiredColorCount,
    isMyTurn,
    pendingDecision,
    isReadyForRound,
    visibleHand,
    canReveal,
    cuttablePlayerIds,
    activeTurnPlayerName,
    isPendingDecisionRequester,
    pendingDecisionRequesterName,
  };
}
