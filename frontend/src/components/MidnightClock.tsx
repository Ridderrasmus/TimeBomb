interface MidnightClockProps {
  round: number;
  maxRounds: number;
  cutsThisRound: number;
  cutsPerRound: number;
}

const CENTER = 100;

const polar = (fraction: number, radius: number) => {
  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  return {
    x: CENTER + Math.cos(angle) * radius,
    y: CENTER + Math.sin(angle) * radius,
  };
};

/** Each round is a quarter of the dial and each cut moves the hand towards twelve, when time is up. */
export function MidnightClock({
  round,
  maxRounds,
  cutsThisRound,
  cutsPerRound,
}: MidnightClockProps) {
  const progress = Math.min(1, (round - 1 + cutsThisRound / Math.max(1, cutsPerRound)) / maxRounds);
  const tickCount = maxRounds * Math.max(1, cutsPerRound);
  const end = polar(progress, 78);

  return (
    <svg
      className="midnight-clock"
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Round ${round} of ${maxRounds}, ${cutsPerRound - cutsThisRound} cuts left this round`}
    >
      <circle className="clock-rim" cx="100" cy="100" r="96" />
      <circle className="clock-face" cx="100" cy="100" r="87" />
      {progress > 0 && progress < 1 && (
        <path
          className="clock-elapsed"
          d={`M100 100 L100 22 A78 78 0 ${progress > 0.5 ? 1 : 0} 1 ${end.x} ${end.y} Z`}
        />
      )}
      {Array.from({ length: tickCount }, (_, index) => {
        const isRoundMark = index % Math.max(1, cutsPerRound) === 0;
        const outer = polar(index / tickCount, 82);
        const inner = polar(index / tickCount, isRoundMark ? 66 : 75);
        return (
          <line
            key={index}
            className={`clock-mark${isRoundMark ? " is-round" : ""}${index === 0 ? " is-midnight" : ""}`}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
          />
        );
      })}
      <g className="clock-hand" style={{ transform: `rotate(${progress * 360}deg)` }}>
        <path d="M100 112 L96 100 L100 28 L104 100 Z" />
      </g>
      <circle className="clock-pin" cx="100" cy="100" r="6" />
    </svg>
  );
}
