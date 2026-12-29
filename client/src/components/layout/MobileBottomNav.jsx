import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Count, MoreMenu, useMenu } from './MoreMenu';
import { getNavigation, isResponder } from './navigation';
import SosButton from './SosButton';

const tabClass = (active) =>
  cn(
    'grid min-h-[56px] min-w-0 flex-1 cursor-pointer touch-manipulation select-none place-items-center rounded-full [-webkit-tap-highlight-color:transparent]',
    active ? 'text-primary' : 'text-ink'
  );

// The current tab: the same icon, filled in and blue. No glow, no shape behind it, and the change is instant.
const Tab = ({ icon: Icon, solid: SolidIcon = Icon, label, active, count }) => (
  <span className="relative">
    {active ? <SolidIcon className="h-7 w-7" strokeWidth="2.5" /> : <Icon className="h-7 w-7" strokeWidth={1.9} aria-hidden="true" />}
    <Count value={count} max={9} className="absolute -right-2.5 -top-2 border-2 border-surface" />
    <span className="sr-only">{label}</span>
  </span>
);

/**
 * Phone bar: a floating capsule with the tabs as icons (their names are there for screen readers), and SOS as its own round button beside it.
 * It is part of the page flow, so nothing scrolls under it and SOS is never covered.
 */
export const MobileBottomNav = ({ user, unreadCount = 0, sos, onAskAssistant, onCall, onSignOut }) => {
  const { pathname } = useLocation();
  const menu = useMenu();
  const { main, more } = getNavigation(user);

  const alertsInMore = more.some((item) => item.path === '/notifications');
  const moreActive = menu.isOpen || more.some((item) => item.path === pathname);

  return (
    <div className="relative z-40 shrink-0 px-3 pb-[max(12px,env(safe-area-inset-bottom))] pt-1.5 text-ink md:hidden">
      <div className="flex items-center gap-2 min-[360px]:gap-2.5">
        <nav aria-label="Main" className="flex min-w-0 flex-1 rounded-full bg-surface p-1 shadow-float">
          {main.map(({ path, end, icon, solid, label }) => (
            <NavLink key={path} to={path} end={end} className={({ isActive }) => tabClass(isActive && !menu.isOpen)}>
              {({ isActive }) => (
                <Tab icon={icon} solid={solid} label={label} active={isActive && !menu.isOpen} count={path === '/notifications' ? unreadCount : 0} />
              )}
            </NavLink>
          ))}

          <div ref={menu.boxRef} className="flex min-w-0 flex-1">
            <button
              ref={menu.buttonRef}
              type="button"
              onClick={() => menu.setIsOpen((open) => !open)}
              aria-expanded={menu.isOpen}
              aria-controls="more-menu"
              className={tabClass(moreActive)}
            >
              <Tab icon={Menu} label="More" active={moreActive} count={alertsInMore ? unreadCount : 0} />
            </button>
            {menu.isOpen && (
              <MoreMenu
                id="more-menu"
                items={more}
                unreadCount={unreadCount}
                onClose={() => menu.setIsOpen(false)}
                onAskAssistant={onAskAssistant}
                onCall={onCall}
                onSignOut={onSignOut}
                className="absolute inset-x-3 bottom-[calc(100%+6px)] max-h-[65dvh] origin-bottom rounded-sheet p-3 shadow-float"
              />
            )}
          </div>
        </nav>

        {!isResponder(user) && <SosButton {...sos} className="h-16 w-16" />}
      </div>
    </div>
  );
};

export default MobileBottomNav;
