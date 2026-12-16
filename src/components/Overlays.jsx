import { Check, X } from "lucide-react";

export function Toast({ message }) {
  return <div className={`toast ${message ? "show" : ""}`} role="status"><Check size={14} />{message}</div>;
}

export function ConfirmDeleteModal({ open, onClose, onConfirm }) {
  if (!open) return null;
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title">
        <div className="modal-head"><h2 id="delete-title">Delete business?</h2><button onClick={onClose} aria-label="Close"><X size={15} /></button></div>
        <p className="muted">This action cannot be undone.</p>
        <button className="button danger full" onClick={onConfirm}>Delete business</button>
      </div>
    </div>
  );
}