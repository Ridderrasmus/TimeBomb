import { useEffect, useMemo, useState } from "react";
import { encode } from "uqr";

import { lobbyApi } from "../services/lobbyApi";
import { describePlayersNeeded, describeStartBlocker } from "../utils/lobbyStatus";
import { GameOptions } from "./GameOptions";
import type { LobbyScreenProps } from "./LobbyScreen";
import { RulesSheet } from "./RulesSheet";

const MAX_PLAYERS = 6;

const isLocalHost = () => ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);

/** Origins phones can open. "localhost" only works on this machine, so ask the server for others. */
function useJoinOrigins() {
  const [origins, setOrigins] = useState<string[]>(() =>
    isLocalHost() ? [] : [window.location.origin],
  );

  useEffect(() => {
    if (!isLocalHost()) {
      return;
    }

    const { protocol, port, origin } = window.location;
    lobbyApi
      .getHostAddresses()
      .then((addresses) =>
        setOrigins(
          addresses.length > 0
            ? addresses.map((address) => `${protocol}//${address}${port ? `:${port}` : ""}`)
            : [origin],
        ),
      )
      .catch(() => setOrigins([origin]));
  }, []);

  return origins;
}

function QrCode({ text }: { text: string }) {
  const { path, size } = useMemo(() => {
    const qr = encode(text, { border: 2 });
    return {
      size: qr.size,
      path: qr.data
        .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")))
        .join(""),
    };
  }, [text]);

  return (
    <svg
      className="qr"
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`QR code for ${text}`}
    >
      <path d={path} />
    </svg>
  );
}

export function BigScreenLobby({
  lobbyCode,
  players,
  rulesDraft,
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
  const origins = useJoinOrigins();
  const [originIndex, setOriginIndex] = useState(0);
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const origin = origins[originIndex % Math.max(1, origins.length)];
  const playersNeeded = describePlayersNeeded(players.length);
  const startBlocker = describeStartBlocker(players.length, rulesDraft);

  return (
    <main className="big-lobby" aria-label="Lobby">
      <section className="join-panel" aria-label="How to join">
        <h1 className="wordmark">Time Bomb</h1>
        {origin && <QrCode text={`${origin}/?join=${lobbyCode}`} />}
        <p className="join-help">
          Scan with your phone on the same Wi-Fi, or open{" "}
          <strong>{origin?.replace(/^https?:\/\//, "")}</strong> and enter
        </p>
        <p className="big-code">{lobbyCode}</p>
        {origins.length > 1 && (
          <button
            type="button"
            className="button button-quiet"
            onClick={() => setOriginIndex((index) => index + 1)}
          >
            Phones can't connect? Try another address
          </button>
        )}
      </section>

      <section className="big-seats" aria-label="Players">
        <h2>{playersNeeded ?? `${players.length} players in`}</h2>
        <ul className="seat-list">
          {players.map((player) => (
            <li key={player.id} className="seat">
              <span className="seat-name">{player.name}</span>
              <button
                type="button"
                className="button button-quiet"
                disabled={busy}
                onClick={() => onKickPlayer(player.id)}
                aria-label={`Remove ${player.name}`}
              >
                Remove
              </button>
            </li>
          ))}
          {Array.from({ length: Math.max(0, MAX_PLAYERS - players.length) }, (_, index) => (
            <li key={`empty-${index}`} className="seat is-empty" aria-hidden="true" />
          ))}
        </ul>

        {rulesDraft && (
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
        {error && (
          <p className="notice is-error" role="alert">
            {error}
          </p>
        )}

        <div className="lobby-actions">
          <button
            type="button"
            className="button button-primary"
            onClick={onStartGame}
            disabled={busy || !hubReady || startBlocker !== null}
          >
            {startBlocker ?? "Start game"}
          </button>
          <div className="button-row">
            <FullscreenButton />
            <button type="button" className="button" onClick={() => setIsRulesOpen(true)}>
              Rules
            </button>
            <button type="button" className="button" onClick={onLeaveLobby} disabled={busy}>
              Close game
            </button>
            {showDebugSpawnButton && (
              <button
                type="button"
                className="button"
                onClick={onDebugSpawnPlayers}
                disabled={busy}
              >
                Add debug players
              </button>
            )}
          </div>
        </div>
      </section>

      {isRulesOpen && (
        <RulesSheet
          variant={rulesDraft?.variant ?? "Standard"}
          onClose={() => setIsRulesOpen(false)}
        />
      )}
    </main>
  );
}

function FullscreenButton() {
  if (!document.fullscreenEnabled) {
    return null;
  }

  return (
    <button
      type="button"
      className="button"
      onClick={() => {
        void (document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen());
      }}
    >
      Full screen
    </button>
  );
}
