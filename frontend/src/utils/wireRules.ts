import type { GameVariant, WireColor } from "../types/game";

/** Number of wires of one colour that sets off the bomb. */
export const getDetonationCount = (color: WireColor, variant: GameVariant) =>
  variant === "Evolution" && color === "Green" ? 3 : 4;

export const EVOLUTION_EFFECTS: Record<WireColor, string> = {
  Green: "Explodes at three",
  Orange: "Shortens round 4",
  Pink: "Two in a row explode",
  Yellow: "Can't be defused",
  Blue: "Reactivates a defused colour",
  Red: "Next target is random",
};
