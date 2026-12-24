import { HubConnectionBuilder, HubConnectionState, LogLevel } from "@microsoft/signalr";

import type {
  LobbyStateDto,
  PlayerPrivateStateDto,
  WireColor,
} from "../types/game";

interface ConnectOptions {
  onLobbyStateUpdated: (state: LobbyStateDto) => void;
  /** The connection dropped. The service keeps retrying until it succeeds or is disconnected. */
  onDisconnected: () => void;
  /** Connected and joined, for the first time or again. */
  onConnected: () => Promise<void> | void;
  /** The server no longer knows this lobby. */
  onLobbyClosed: () => void;
}

const MAX_RETRY_DELAY_MS = 3000;
const ALIVE_CHECK_MS = 2500;

const retryDelay = (attempt: number) =>
  attempt === 0 ? 0 : Math.min(400 * 2 ** attempt, MAX_RETRY_DELAY_MS);

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export class GameHubService {
  private connection: ReturnType<HubConnectionBuilder["build"]> | null = null;

  /** Call once per service instance; create a new instance for another lobby. */
  async connect(lobbyCode: string, options: ConnectOptions) {
    const connection = new HubConnectionBuilder()
      .withUrl("/hubs/game")
      // Never give up: a locked phone can be away for minutes.
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: ({ previousRetryCount }) => retryDelay(previousRetryCount),
      })
      .configureLogging(LogLevel.Warning)
      .build();

    this.connection = connection;

    const joinChannel = async () => {
      try {
        await connection.invoke("JoinLobbyChannel", lobbyCode);
      } catch {
        // If the connection is still up, the server itself refused: the lobby is gone.
        if (this.connection === connection && connection.state === HubConnectionState.Connected) {
          options.onLobbyClosed();
        }
        return;
      }

      if (this.connection === connection) {
        await options.onConnected();
      }
    };

    const startUntilConnected = async () => {
      for (let attempt = 0; this.connection === connection; attempt += 1) {
        await wait(retryDelay(attempt));
        if (this.connection !== connection) {
          return;
        }

        try {
          await connection.start();
        } catch {
          options.onDisconnected();
          continue;
        }

        await joinChannel();
        return;
      }
    };

    connection.on("LobbyStateUpdated", options.onLobbyStateUpdated);
    connection.on("LobbyDeleted", options.onLobbyClosed);
    connection.onreconnecting(() => options.onDisconnected());
    connection.onreconnected(() => joinChannel());
    connection.onclose(() => {
      if (this.connection === connection) {
        options.onDisconnected();
        void startUntilConnected();
      }
    });

    await startUntilConnected();
  }

  /**
   * After a phone wakes up, its socket can look open while being dead. Ask for fresh state,
   * and restart the connection if no answer comes back quickly.
   */
  async ensureAlive(lobbyCode: string) {
    const connection = this.connection;
    if (connection?.state !== HubConnectionState.Connected) {
      return;
    }

    const answered = await Promise.race([
      connection.invoke("RequestLobbyState", lobbyCode).then(
        () => true,
        () => false,
      ),
      wait(ALIVE_CHECK_MS).then(() => false),
    ]);

    if (!answered && this.connection === connection) {
      await connection.stop();
    }
  }

  async disconnect() {
    const connection = this.connection;
    this.connection = null;
    if (!connection) {
      return;
    }

    connection.off("LobbyStateUpdated");
    connection.off("LobbyDeleted");
    await connection.stop();
  }

  async leaveLobbyChannel(lobbyCode: string) {
    await this.connection?.invoke("LeaveLobbyChannel", lobbyCode);
  }

  async requestLobbyState(lobbyCode: string) {
    await this.connection?.invoke("RequestLobbyState", lobbyCode);
  }

  async requestPrivateState(lobbyCode: string, playerId: string) {
    return (await this.connection?.invoke(
      "RequestPrivateState",
      lobbyCode,
      playerId,
    )) as PlayerPrivateStateDto;
  }

  async startGame(lobbyCode: string, playerId: string) {
    await this.connection?.invoke("StartGame", lobbyCode, playerId);
  }

  async returnToLobby(lobbyCode: string, playerId: string) {
    await this.connection?.invoke("ReturnToLobby", lobbyCode, playerId);
  }

  async revealWire(lobbyCode: string, playerId: string, targetPlayerId: string) {
    await this.connection?.invoke(
      "RevealWire",
      lobbyCode,
      playerId,
      targetPlayerId,
    );
  }

  async resolvePendingDecision(lobbyCode: string, playerId: string, selectedColor: WireColor) {
    await this.connection?.invoke(
      "ResolvePendingDecision",
      lobbyCode,
      playerId,
      selectedColor,
    );
  }

  async markRoundReady(lobbyCode: string, playerId: string) {
    await this.connection?.invoke("MarkRoundReady", lobbyCode, playerId);
  }
}