import { useEffect, useState } from "react";
import { GRACE } from "@/quiz/engine";

const WARNED = 5;

interface Props {
  /** Milliseconds left when the question appears, more than `seconds` while it is read aloud. */
  left: number;
  seconds: number;
  /** Santa reads the question: nobody may answer yet. */
  reading: boolean;
  onTick: (last: boolean) => void;
  onEnd: () => void;
}

/** Time left to answer, for one question: shown afresh at the next one. */
export function Countdown({ left, seconds, reading, onTick, onEnd }: Props) {
  const [total] = useState(left);
  const [remaining, setRemaining] = useState(Math.min(seconds, Math.ceil(left / 1000)));
  useEffect(() => {
    // The page was reloaded after the time.
    if (total <= 0) {
      onEnd();
      return;
    }
    const end = performance.now() + total;
    let shown = Math.min(seconds, Math.ceil(total / 1000)), late: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      const now = Math.min(seconds, Math.max(0, Math.ceil((end - performance.now()) / 1000)));
      if (now === shown) return;
      shown = now;
      setRemaining(now);
      if (now === 0) {
        clearInterval(timer);
        // The answers tapped at the last moment are still on their way.
        late = setTimeout(onEnd, GRACE);
      } else if (now <= WARNED) onTick(now === 1);
    }, 50);
    return () => {
      clearInterval(timer);
      clearTimeout(late);
    };
  }, [total, seconds, onTick, onEnd]);
  return (
    <div className="countdown" data-short={remaining <= WARNED} role="timer">
      <svg viewBox="-60 -60 120 120" aria-hidden="true">
        <circle r="52" fill="#0c1c3a" stroke="#fffdf7" strokeWidth="5" />
        <circle className="countdown-ring" r="44" fill="none" strokeWidth="9" pathLength="100"
          style={{ animationDuration: `${seconds}s`, animationDelay: `${total / 1000 - seconds}s` }} />
      </svg>
      <strong>{remaining}</strong>
      {reading && <p className="countdown-reading">Écoutez la question…</p>}
    </div>
  );
}
