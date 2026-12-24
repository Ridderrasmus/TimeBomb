import type { FormEventHandler } from "react";

import type { LobbyMode } from "../hooks/useLobbySession";

export interface LobbySetupFormProps {
  playerName: string;
  lobbyCode: string;
  mode: LobbyMode;
  busy: boolean;
  error: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onPlayerNameChange: (value: string) => void;
  onLobbyCodeChange: (value: string) => void;
  onModeChange: (mode: LobbyMode) => void;
}

const MODES: { mode: LobbyMode; label: string; hint: string; action: string }[] = [
  {
    mode: "screen",
    label: "Big screen",
    hint: "Everyone sees this screen and plays on their own phone.",
    action: "Open the big screen",
  },
  {
    mode: "join",
    label: "Join",
    hint: "Enter the code shown on the big screen.",
    action: "Join game",
  },
  {
    mode: "create",
    label: "No screen",
    hint: "Host and play on this device, without a shared screen.",
    action: "Create game",
  },
];

export function LobbySetupForm({
  playerName,
  lobbyCode,
  mode,
  busy,
  error,
  onSubmit,
  onPlayerNameChange,
  onLobbyCodeChange,
  onModeChange,
}: LobbySetupFormProps) {
  const current = MODES.find((option) => option.mode === mode) ?? MODES[1];

  return (
    <main className="setup" aria-label="Start or join a game">
      <h1 className="wordmark">Time Bomb</h1>

      <form onSubmit={onSubmit} className="panel form">
        <div className="mode-tabs" role="group" aria-label="How do you want to play?">
          {MODES.map((option) => (
            <button
              key={option.mode}
              type="button"
              aria-pressed={option.mode === mode}
              onClick={() => onModeChange(option.mode)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p>{current.hint}</p>

        {mode === "join" && (
          <label>
            Code
            <input
              className="code-input"
              value={lobbyCode}
              onChange={(event) => onLobbyCodeChange(event.target.value.toUpperCase())}
              maxLength={6}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
            />
          </label>
        )}

        {mode !== "screen" && (
          <label>
            Your name
            <input
              value={playerName}
              onChange={(event) => onPlayerNameChange(event.target.value)}
              maxLength={14}
              autoComplete="nickname"
              enterKeyHint="go"
            />
          </label>
        )}

        {error && (
          <p className="notice is-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="button button-primary">
          {busy ? "One moment…" : current.action}
        </button>
      </form>
    </main>
  );
}
