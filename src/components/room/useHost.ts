import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import type { GameSound } from "@/audio/gameSound";

/** Prepares the sound of the page; tells whether the browser allows it yet. */
export function useGameSound(sound: GameSound): boolean {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    sound.prepare(() => setAwake(true));
    const wake = () => sound.wake();
    addEventListener("click", wake);
    addEventListener("keyup", wake);
    // Also on the way down: a key may start a question, whose voice must be heard.
    addEventListener("keydown", wake);
    return () => {
      removeEventListener("keydown", wake);
      removeEventListener("click", wake);
      removeEventListener("keyup", wake);
      sound.close();
    };
  }, [sound]);
  return awake;
}

const SOUND_KEY = "sound-choices";
const DEFAULT_SOUND = JSON.stringify({ music: true, muted: false });
const soundListeners = new Set<() => void>();

function subscribeSound(listener: () => void): () => void {
  soundListeners.add(listener);
  return () => soundListeners.delete(listener);
}

/** A string, so that the same choices compare equal from one render to the next. */
function readSound(): string {
  return (typeof localStorage === "undefined" ? null : localStorage.getItem(SOUND_KEY)) ?? DEFAULT_SOUND;
}

function saveSound(choice: { music?: boolean; muted?: boolean }): void {
  localStorage.setItem(SOUND_KEY, JSON.stringify({ ...parseSound(readSound()), ...choice }));
  for (const listener of soundListeners) listener();
}

function parseSound(saved: string): { music: boolean; muted: boolean } {
  try {
    const { music, muted } = JSON.parse(saved) as { music?: unknown; muted?: unknown };
    return { music: music !== false, muted: muted === true };
  } catch {
    return { music: true, muted: false };
  }
}

const setMusic = (music: boolean) => saveSound({ music });
const setMuted = (muted: boolean) => saveSound({ muted });

/** Music and mute, kept from one page to the other, the loto included: the host chose them once for the evening. */
export function useSharedSoundChoices() {
  // The server knows nothing of the browser: it renders the defaults, the browser then its choices.
  const { music, muted } = parseSound(useSyncExternalStore(subscribeSound, readSound, () => DEFAULT_SOUND));
  return { music, setMusic, muted, setMuted };
}

/** The shared choices, applied to the sound of a phone game or of the menu. */
export function useSoundChoices(sound: GameSound) {
  const choices = useSharedSoundChoices();
  const { muted } = choices;
  useEffect(() => sound.mute(muted), [sound, muted]);
  return choices;
}

/** Nobody touches the computer for minutes, during a draw or a podium: the screen must stay on. */
export function useScreenAwake(): void {
  useEffect(() => {
    const keepAwake = () => {
      // Refused on battery saver, for instance: the game goes on.
      if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").catch(() => undefined);
    };
    keepAwake();
    document.addEventListener("visibilitychange", keepAwake);
    return () => document.removeEventListener("visibilitychange", keepAwake);
  }, []);
}

// The control last clicked keeps the focus, but Enter must not press it again: Chrome counts any key as
// coming from the keyboard, so :focus-visible cannot tell.
let clicked: EventTarget | null = null, pointing = false;
/** A clicked control shows no focus ring, even when Chrome would draw one after an earlier Tab. */
const remember = (target: EventTarget | null, ring = false): void => {
  if (clicked instanceof HTMLElement) delete clicked.dataset.clicked;
  clicked = target;
  if (ring && target instanceof HTMLElement) target.dataset.clicked = "";
};
if (typeof window !== "undefined") {
  addEventListener("pointerdown", (event) => {
    pointing = true;
    remember(event.target instanceof Element ? event.target.closest("button, a, summary, [tabindex]") : null);
  }, true);
  addEventListener("keydown", (event) => {
    pointing = false;
    // Not on focus: a dialog closed gives the focus back to the button that opened it, still a clicked one.
    if (event.key === "Tab") remember(null);
  }, true);
}

/** Whether the last thing the host did was with the mouse, not a key. */
export const lastByPointer = (): boolean => pointing;

/** The focus moved by the page on behalf of a mouse click stays a clicked one. */
export const markClicked = (target: EventTarget | null): void => remember(target, true);

/** Whether the focus came from the keyboard, so that Enter belongs to that button or link. */
export const focusedByKeyboard = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && target !== document.body && target !== clicked;

/** Keys of the host, unless a dialog is open. */
export function useKeys(actions: Record<string, () => void>, disabled: boolean): void {
  useEffect(() => {
    if (disabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      // Typing in a field is not an order.
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
      // Enter presses the button reached with Tab, never again one only clicked with the mouse.
      if (event.key === "Enter") {
        if (focusedByKeyboard(event.target)) return;
        event.preventDefault();
      }
      const action = actions[event.key.toLowerCase()];
      // Space must not press the focused button as well, unless it has nothing else to do: a « + » reached with Tab.
      if (action || (event.key === " " && !focusedByKeyboard(event.target))) event.preventDefault();
      action?.();
    };
    // A button is pressed by Space when the key comes back up.
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === " " && (actions[" "] || !focusedByKeyboard(event.target))) event.preventDefault();
    };
    addEventListener("keydown", onKey);
    addEventListener("keyup", onKeyUp);
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("keyup", onKeyUp);
    };
  }, [actions, disabled]);
}

/** When a player's × goes away with them, the focus moves to the next ×, not to the top of the page. */
export function useFocusAfterRemoval(list: RefObject<HTMLElement | null>, players: readonly unknown[]): void {
  const last = useRef<{ at: number; count: number; cross: EventTarget | null } | null>(null);
  useEffect(() => {
    const root = list.current;
    if (!root) return;
    const crosses = () => [...root.querySelectorAll<HTMLButtonElement>("button[data-remove]")];
    const onFocus = (event: FocusEvent) => {
      const at = crosses().indexOf(event.target as HTMLButtonElement);
      last.current = at < 0 ? null : { at, count: crosses().length, cross: event.target };
    };
    root.addEventListener("focusin", onFocus);
    return () => root.removeEventListener("focusin", onFocus);
  }, [list]);
  useEffect(() => {
    const root = list.current, was = last.current;
    if (!root || !was || document.activeElement !== document.body) return;
    const now = [...root.querySelectorAll<HTMLButtonElement>("button[data-remove]")];
    const next = now[Math.min(was.at, now.length - 1)];
    if (now.length >= was.count || !next) return;
    // A × clicked with the mouse hands over a × that Enter does not press: Enter still starts the game.
    // Decided now: the × may have been reached with Tab, then clicked.
    if (!focusedByKeyboard(was.cross)) markClicked(next);
    next.focus();
  }, [list, players]);
}
