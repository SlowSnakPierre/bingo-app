/** From this many right answers in a row, the flame shows next to the name. */
const SHOWN = 2;

/** A little flame and the count of right answers in a row. */
export function Streak({ count }: { count: number }) {
  if (count < SHOWN) return null;
  return (
    <span className="streak" title={`${count} d’affilée`}>
      <Flame />{count}
    </span>
  );
}

export function Flame() {
  return (
    <svg viewBox="0 0 20 26" aria-hidden="true">
      <path d="M10 1c1.6 4.6 8 7.6 8 15a8 8 0 0 1-16 0c0-3.6 1.8-5.8 3.8-7.6.2 2.4.9 3.8 2.2 4.6C7.6 9.2 8 5 10 1Z" fill="#f0662a" />
      <path d="M10.4 11.6c1.2 2.8 4.1 4.3 4.1 7.9a4.5 4.5 0 0 1-9 0c0-2.3 1.5-3.6 2.4-4.8.4 1.3 1 2 1.9 2.5-.2-2-.1-3.6.6-5.6Z" fill="#ffd45e" />
    </svg>
  );
}
