/** The keyboard key that does the same as the button it sits in, shown small after its label. */
export function Key({ name }: { name: string }) {
  return <kbd className="key" aria-hidden="true">{name}</kbd>;
}
