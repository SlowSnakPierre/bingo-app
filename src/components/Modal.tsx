import { useEffect, useRef, type ReactNode } from "react";
import { focusedByKeyboard, lastByPointer, markClicked } from "./room/useHost";

interface Props {
  title: string;
  /** Narrow, without the close button: the content has its own. */
  compact?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Native dialog: the browser handles the Escape key and keeps the focus inside. */
export function Modal({ title, compact = false, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!, opener = document.activeElement;
    // Opened by a mouse click, maybe on a menu item that is gone: its opener is a clicked one.
    const clicked = lastByPointer() || !focusedByKeyboard(opener);
    dialog.showModal();
    // React's autoFocus runs before the dialog opens, too early to work here.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    // Closed after React removed it, the browser no longer gives the focus back: we do.
    return () => {
      dialog.close();
      if (!(opener instanceof HTMLElement) || !opener.isConnected) return;
      // Opened with the mouse, the button stays out of Enter's reach.
      if (clicked) markClicked(opener);
      opener.focus();
    };
  }, []);
  return (
    <dialog ref={ref} className="modal" data-compact={compact} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <header>
        <h2>{title}</h2>
        {!compact && <button type="button" className="quiet" onClick={onClose}>Fermer</button>}
      </header>
      {children}
    </dialog>
  );
}
