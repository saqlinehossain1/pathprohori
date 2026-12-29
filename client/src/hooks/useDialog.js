import { useEffect, useRef } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Open dialogs, newest last. Only the newest one reacts to the keyboard.
const openDialogs = [];

/**
 * Keyboard behaviour for a dialog: focus moves in and comes back, Tab stays inside and
 * Escape closes. Put the returned ref on the panel, which needs tabIndex={-1}.
 */
export const useDialog = (isOpen, onClose) => {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const panel = panelRef.current;
    const returnTo = document.activeElement;
    const token = {};
    openDialogs.push(token);
    if (!panel.contains(document.activeElement)) panel.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (event) => {
      if (openDialogs[openDialogs.length - 1] !== token || event.defaultPrevented) return;
      // The SOS and guardian alert screens open above dialogs. Leave their keys alone.
      const active = document.activeElement;
      if (active && active !== document.body && !panel.contains(active)) return;

      if (event.key === 'Escape') {
        onCloseRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      const first = items[0] || panel;
      const last = items[items.length - 1] || panel;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      openDialogs.splice(openDialogs.indexOf(token), 1);
      document.body.style.overflow = previousOverflow;
      if (returnTo?.isConnected) returnTo.focus?.();
    };
  }, [isOpen]);

  return panelRef;
};

export default useDialog;
