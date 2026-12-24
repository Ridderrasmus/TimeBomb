import type { WireCard } from "../types/game";

interface WireCardFaceProps {
  card: WireCard;
}

export const describeWire = (card: WireCard) =>
  card.kind === "Defuse" ? "Defuser" : `${card.color ?? "Unknown"} bomb wire`;

/** A manila card with one wire on it. A defuser shows a cleanly cut wire. */
export function WireCardFace({ card }: WireCardFaceProps) {
  const isDefuse = card.kind === "Defuse";

  return (
    <div
      className={`wire-face ${isDefuse ? "is-defuse" : `is-bomb wire-${card.color?.toLowerCase()}`}`}
      role="img"
      aria-label={describeWire(card)}
    >
      <svg viewBox="0 0 60 78" aria-hidden="true" focusable="false">
        {isDefuse ? (
          <>
            <path className="wire-face-line" d="M30 0 C30 14 22 18 22 29" />
            <path className="wire-face-line" d="M30 78 C30 64 38 60 38 49" />
            <path className="wire-face-copper" d="M22 29 l-3 6 M22 29 l0 7 M22 29 l3 6" />
            <path className="wire-face-copper" d="M38 49 l-3 -6 M38 49 l0 -7 M38 49 l3 -6" />
          </>
        ) : (
          <>
            <path className="wire-face-edge" d="M20 -6 C20 24 44 22 44 39 S18 56 18 84" />
            <path
              className="wire-face-line is-bomb-line"
              d="M20 -6 C20 24 44 22 44 39 S18 56 18 84"
            />
            <path className="wire-face-shine" d="M17 -6 C17 25 41 23 41 38" />
          </>
        )}
      </svg>
      <span className="wire-face-name">{isDefuse ? "Defuser" : card.color}</span>
    </div>
  );
}
