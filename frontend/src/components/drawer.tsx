'use client';
import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

type Props = { open: boolean; onClose(): void; side: 'left' | 'right' | 'top'; label: string; children: ReactNode };

/** A panel that slides over the page. The browser's own dialog keeps focus inside, closes on Escape and gives focus back. */
export function Drawer({ open, onClose, side, label, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    // The children cover the whole panel, so a click on the dialog itself is a click outside it.
    <dialog ref={ref} className={`drawer ${side}`} aria-label={label} onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="drawer-panel">{children}</div>
    </dialog>
  );
}

export const DrawerHead = ({ title, onClose }: { title: string; onClose(): void }) => (
  <div className="drawer-head">
    <h2>{title}</h2>
    <button type="button" className="icon" aria-label="Close" onClick={onClose}><X size={22} /></button>
  </div>
);
