import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  /** Narrow, without the close button: the content has its own. */
  compact?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** Native dialog: the browser handles the focus and the Escape key. */
export function Modal({ title, compact = false, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // React's autoFocus runs before the dialog opens, too early to work here.
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog.close();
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
