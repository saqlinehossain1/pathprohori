import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LogOut, MessageCircle, Moon, Phone } from 'lucide-react';
import { cn } from '../../utils/cn';
import { setDark, useIsDark } from '../../utils/theme';

/** Unread number on Alerts. */
export const Count = ({ value, max = 99, className = '' }) =>
  value > 0 ? (
    <span
      className={cn(
        'min-w-[20px] rounded-full bg-logo-wine px-1.5 text-center text-[12px] font-semibold leading-5 text-logo-petal tabular-nums',
        className
      )}
    >
      {value > max ? `${max}+` : value}
      <span className="sr-only"> unread</span>
    </span>
  ) : null;

/** Open state for a small menu: closes on Escape, a press outside, or a page change. */
export const useMenu = () => {
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const boxRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => setIsOpen(false), [pathname]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOutside = (event) => {
      if (!boxRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  return { isOpen, setIsOpen, boxRef, buttonRef };
};

const rowClass = (active) =>
  cn(
    'flex min-h-[52px] w-full cursor-pointer items-center gap-3 rounded-control px-3 text-left text-body transition-colors duration-quick hover:bg-tint active:bg-tint',
    active ? 'bg-tint font-bold text-primary' : 'text-ink'
  );

const iconClass = 'h-[22px] w-[22px] shrink-0';

/** The menu stays open, so the change is seen and one more tap undoes it. */
const DarkSwitch = () => {
  const isDark = useIsDark();
  return (
    <button type="button" role="switch" aria-checked={isDark} className={rowClass(false)} onClick={() => setDark(!isDark)}>
      <Moon className={iconClass} aria-hidden="true" />
      <span className="flex-1">Dark mode</span>
      <span className={cn('h-7 w-12 shrink-0 rounded-full border-2 p-0.5', isDark ? 'border-primary bg-primary' : 'border-edge')} aria-hidden="true">
        <span className={cn('block h-5 w-5 rounded-full transition-transform duration-move ease-settle', isDark ? 'translate-x-5 bg-primary-on' : 'bg-edge')} />
      </span>
    </button>
  );
};

/** What sits behind "More". Leave out onAskAssistant or onCall where they have their own button. */
export const MoreMenu = ({ id, items, unreadCount, onClose, onAskAssistant, onCall, onSignOut, className }) => {
  const choose = (action) => () => {
    onClose();
    action();
  };

  return (
    <div id={id} className={cn('animate-rise overflow-y-auto overscroll-contain bg-surface', className)}>
      <ul>
        {items.map(({ path, icon: Icon, label }) => (
          <li key={path}>
            <NavLink to={path} onClick={onClose} className={({ isActive }) => rowClass(isActive)}>
              <Icon className={iconClass} aria-hidden="true" />
              <span className="flex-1">{label}</span>
              {path === '/notifications' && <Count value={unreadCount} />}
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="mt-2 border-t border-line pt-2">
        {onAskAssistant && (
          <button type="button" className={rowClass(false)} onClick={choose(onAskAssistant)}>
            <MessageCircle className={iconClass} aria-hidden="true" />
            Ask Prohori
          </button>
        )}
        {onCall && (
          <button type="button" className={rowClass(false)} onClick={choose(onCall)}>
            <Phone className={iconClass} aria-hidden="true" />
            Call someone
          </button>
        )}
        <DarkSwitch />
        <button type="button" className={rowClass(false)} onClick={choose(onSignOut)}>
          <LogOut className={iconClass} aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );
};

export default MoreMenu;
