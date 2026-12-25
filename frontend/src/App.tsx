import { Suspense, lazy } from "react";

import "./App.css";
import "./game.css";
import "./bigScreen.css";
import { ActiveGameUi } from "./components/ActiveGameUi";
import { BigScreenGame } from "./components/BigScreenGame";
import { BigScreenLobby } from "./components/BigScreenLobby";
import { LobbyScreen } from "./components/LobbyScreen";
import { LobbySetupForm } from "./components/LobbySetupForm";
import { RevealOverlay } from "./components/RevealOverlay";
import { VictoryScreen } from "./components/VictoryScreen";
import {
  AppSessionProvider,
  useAppDevMode,
  useAppSessionActions,
  useAppSessionState,
} from "./context/AppSessionContext";
import { useRevealSequence } from "./hooks/useRevealSequence";
import { useWakeLock } from "./hooks/useWakeLock";
import { getDetonationCount } from "./utils/wireRules";
import {
  selectActiveGameUiProps,
  selectBigScreenGameProps,
  selectLobbyScreenProps,
  selectVictoryScreenProps,
} from "./selectors/appSelectors";

const DevTestGallery = lazy(() =>
  import("./TestGallery").then((module) => ({ default: module.TestGallery })),
);

function AppContent() {
  const session = useAppSessionState();
  const actions = useAppSessionActions();
  const isDevMode = useAppDevMode();
  const game = session.activeGame;
  const { cue, shownWires, dismiss } = useRevealSequence(game);
  useWakeLock(!!session.currentLobby);

  if (session.currentLobby && game) {
    const cueColor = cue?.wire.card.color;
    const isShowingResult = game.outcome.isComplete && !cue;

    return (
      <>
        {isShowingResult ? (
          <VictoryScreen {...selectVictoryScreenProps(session, actions, game)} />
        ) : session.isScreen ? (
          <BigScreenGame {...selectBigScreenGameProps(session, actions, game, shownWires)} />
        ) : (
          <ActiveGameUi
            {...selectActiveGameUiProps(session, actions, game, shownWires, cue !== null)}
          />
        )}
        {cue && (
          <RevealOverlay
            key={cue.key}
            cue={cue}
            players={session.displayedPlayers}
            colorCount={
              game.revealedWires.filter(
                (wire) => wire.card.kind === "Bomb" && wire.card.color === cueColor,
              ).length
            }
            detonationCount={cueColor ? getDetonationCount(cueColor, game.variant) : 4}
            variant={game.variant}
            currentPlayerId={session.isScreen ? undefined : session.playerId}
            onDismiss={dismiss}
          />
        )}
      </>
    );
  }

  if (session.currentLobby) {
    const lobbyScreenProps = selectLobbyScreenProps(session, actions, isDevMode);
    return session.isScreen ? (
      <BigScreenLobby {...lobbyScreenProps} />
    ) : (
      <LobbyScreen {...lobbyScreenProps} />
    );
  }

  if (isDevMode && session.showGallery) {
    return (
      <Suspense fallback={null}>
        <DevTestGallery />
      </Suspense>
    );
  }

  return (
    <LobbySetupForm
      playerName={session.playerName}
      lobbyCode={session.lobbyCode}
      mode={session.mode}
      busy={session.busy}
      error={session.error}
      onSubmit={(event) => void actions.submit(event)}
      onPlayerNameChange={session.setPlayerName}
      onLobbyCodeChange={session.setLobbyCode}
      onModeChange={session.setMode}
    />
  );
}

function App() {
  return (
    <AppSessionProvider>
      <AppContent />
    </AppSessionProvider>
  );
}

export default App;
