import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { LogoMark } from '../common/Logo';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Count, MoreMenu, useMenu } from './MoreMenu';
import { getNavigation } from './navigation';

// Items shrink a little so the whole menu also fits a phone held sideways.
const itemClass = (active) =>
  cn(
    'relative flex max-h-[68px] min-h-[48px] w-full flex-1 cursor-pointer select-none flex-col items-center justify-center gap-0.5 rounded-control text-small',
    'transition-colors duration-quick',
    active ? 'bg-tint font-bold text-primary' : 'text-muted hover:bg-tint/60'
  );

const Item = ({ icon: Icon, label, count }) => (
  <>
    <span className="relative">
      <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
      <Count value={count} max={9} className="absolute -right-5 -top-2 bg-logo-wine text-logo-petal" />
    </span>
    {label}
  </>
);

/** The phone bar turned on its side, for tablets and desktops. */
export const Sidebar = ({ user, unreadCount = 0, onSignOut }) => {
  const { pathname } = useLocation();
  const menu = useMenu();
  const { main, more } = getNavigation(user);
  // There is room for one more than on the phone.
  const items = [...main, more[0]];
  const hidden = more.slice(1);
  const moreActive = menu.isOpen || hidden.some((item) => item.path === pathname);


  return (
    <aside className="relative z-40 hidden w-24 shrink-0 flex-col items-center pb-3 pl-[env(safe-area-inset-left)] pt-4 text-ink shadow-raise bg-surface md:flex">
      <Link to="/" aria-label="Path Prohori home" className="grid h-12 w-12 shrink-0 place-items-center rounded-control">
        <LogoMark className="h-11" />
      </Link>

      <nav aria-label="Main" className="mt-4 flex min-h-0 w-full flex-1 flex-col gap-1 px-2">
        {items.map(({ path, end, icon, label }) => (
          <NavLink key={path} to={path} end={end} className={({ isActive }) => itemClass(isActive && !menu.isOpen)}>
            <Item icon={icon} label={label} count={path === '/notifications' ? unreadCount : 0} />
          </NavLink>
        ))}

        <div ref={menu.boxRef} className="relative flex max-h-[68px] min-h-[48px] flex-1">
          <button
            ref={menu.buttonRef}
            type="button"
            onClick={() => menu.setIsOpen((open) => !open)}
            aria-expanded={menu.isOpen}
            aria-controls="more-menu-side"
            className={itemClass(moreActive)}
          >
            <Item icon={MoreHorizontal} label="More" />
          </button>
          {menu.isOpen && (
            <MoreMenu
              id="more-menu-side"
              items={hidden}
              onClose={() => menu.setIsOpen(false)}
              onSignOut={onSignOut}
              className="absolute bottom-0 left-full ml-4 w-60 rounded-control p-2 shadow-float"
            />
          )}
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
