import React, { useEffect, useRef } from 'react';

const controls = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary';

export default function Modal({ open, labelId, onClose, className, children }) {
  const panel = useRef(null);

  useEffect(() => {
    if (open) panel.current.focus({ preventScroll: true });
  }, [open]);

  function onKeyDown(event) {
    if (event.key === 'Escape') onClose();
    if (event.key !== 'Tab') return;
    const items = [...panel.current.querySelectorAll(controls)].filter((item) => item.getClientRects().length > 0);
    const first = items.at(0);
    const last = items.at(-1);
    const active = document.activeElement;
    if (event.shiftKey && (active === panel.current || active === first)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <div className={`food-modal-shade${open ? ' food-modal-shade--open' : ''}`} inert={!open}>
      <section ref={panel} tabIndex={-1} className={className} role="dialog" aria-modal="true" aria-labelledby={labelId} onKeyDown={onKeyDown}>
        {children}
      </section>
    </div>
  );
}
