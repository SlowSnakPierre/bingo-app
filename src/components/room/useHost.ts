import { useEffect, useState } from "react";
import type { GameSound } from "@/audio/gameSound";

/** Prepares the sound of the page; tells whether the browser allows it yet. */
export function useGameSound(sound: GameSound): boolean {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    sound.prepare(() => setAwake(true));
    const wake = () => sound.wake();
    addEventListener("click", wake);
    addEventListener("keyup", wake);
    return () => {
      removeEventListener("click", wake);
      removeEventListener("keyup", wake);
      sound.close();
    };
  }, [sound]);
  return awake;
}

/** Keys of the host, unless a dialog is open. */
export function useKeys(actions: Record<string, () => void>, disabled: boolean): void {
  useEffect(() => {
    if (disabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const action = actions[event.key.toLowerCase()];
      // Space must not press the focused button as well.
      if (action || event.key === " ") event.preventDefault();
      action?.();
    };
    // A button is pressed by Space when the key comes back up.
    const onKeyUp = (event: KeyboardEvent) => { if (event.key === " ") event.preventDefault(); };
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
    };
  }, [actions, disabled]);
}
