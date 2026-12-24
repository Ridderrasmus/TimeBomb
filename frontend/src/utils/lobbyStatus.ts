import type { RulesDraft } from "../types/game";

const MIN_PLAYERS = 4;

export const describePlayersNeeded = (count: number) => {
  const missing = MIN_PLAYERS - count;
  return missing > 0 ? `${missing} more ${missing === 1 ? "player" : "players"} needed` : null;
};

/** Why the game can't start yet, or null when it can. */
export const describeStartBlocker = (playerCount: number, rules: RulesDraft | null) => {
  const playersNeeded = describePlayersNeeded(playerCount);
  if (playersNeeded || !rules || rules.randomizeCardColors) {
    return playersNeeded;
  }

  return (rules.selectedBombColors?.length ?? 0) === playerCount
    ? null
    : `Pick exactly ${playerCount} colours to start`;
};
