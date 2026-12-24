import { useEffect, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";

import { vibrate } from "../utils/device";

interface HoldToRevealProps {
  label: string;
  className?: string;
  children: ReactNode;
  onRevealed?: () => void;
}

/** Shows its content only while pressed, so a glance across the table gives nothing away. */
export function HoldToReveal({ label, className = "", children, onRevealed }: HoldToRevealProps) {
  const [isHeld, setIsHeld] = useState(false);

  useEffect(() => {
    if (!isHeld) {
      return;
    }

    const hide = () => setIsHeld(false);
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [isHeld]);

  const show = () => {
    setIsHeld(true);
    vibrate(12);
    onRevealed?.();
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    show();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      show();
    }
  };

  return (
    <button
      type="button"
      className={`hold-reveal ${className}${isHeld ? " is-held" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerUp={() => setIsHeld(false)}
      onPointerCancel={() => setIsHeld(false)}
      onKeyDown={handleKeyDown}
      onKeyUp={() => setIsHeld(false)}
      onBlur={() => setIsHeld(false)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {isHeld ? children : <span className="hold-reveal-label">{label}</span>}
    </button>
  );
}
