import { Modal } from "./Modal";

export interface Confirmation {
  title: string;
  detail: string;
  /** The label of the button that goes ahead. */
  action: string;
  run: () => void;
}

/** Our own dialog: the browser's confirm() would leave full screen. */
export function ConfirmModal({ confirmation, onClose }: { confirmation: Confirmation; onClose: () => void }) {
  const { title, detail, action, run } = confirmation;
  return (
    <Modal title={title} compact onClose={onClose}>
      <p>{detail}</p>
      <div className="choices">
        {/* Focused first: Space, pressed all evening to draw, must never erase anything. */}
        <button type="button" data-autofocus onClick={onClose}>Non, revenir</button>
        <button type="button" className="primary" onClick={() => { onClose(); run(); }}>{action}</button>
      </div>
    </Modal>
  );
}
