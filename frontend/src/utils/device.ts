/**
 * Browser helpers that also work on plain http:// over a home network, where
 * crypto.randomUUID, navigator.clipboard and the wake lock are unavailable.
 */

export const generateId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");

export const vibrate = (pattern: number | number[]) => {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    // Vibration is a bonus; iOS does not support it.
  }
};

export const copyText = async (text: string) => {
  if (navigator.clipboard) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const field = document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (!copied) {
    throw new Error("Copy failed.");
  }
};

interface SavedSeat {
  playerId: string;
  playerName: string;
}

const seatKey = (lobbyCode: string) => `timebomb.seat.${lobbyCode.toUpperCase()}`;

/** Remembers the seat after the tab is closed, so a player can scan the code again and carry on. */
export const savedSeats = {
  get(lobbyCode: string): SavedSeat | null {
    try {
      return JSON.parse(localStorage.getItem(seatKey(lobbyCode)) ?? "null") as SavedSeat | null;
    } catch {
      return null;
    }
  },
  set(lobbyCode: string, seat: SavedSeat) {
    localStorage.setItem(seatKey(lobbyCode), JSON.stringify(seat));
  },
  clear(lobbyCode: string) {
    localStorage.removeItem(seatKey(lobbyCode));
  },
};
