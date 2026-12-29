import { AlertTriangle, Bell, CarFront, Home, Info, Mic, User } from 'lucide-react';
import { BellSolid, CarSolid, DangerSolid, HomeSolid } from './TabIcons';

// One name per place, used by the bar, the menu, the page title and the browser tab. The bar shows no names, so its
// icons must say it alone: a car for Ride, the danger sign from the cards for Dangers. solid: the current tab.
const HOME = { label: 'Home', path: '/', icon: Home, solid: HomeSolid, end: true };
const RIDE = { label: 'Ride', path: '/log-journey', icon: CarFront, solid: CarSolid };
const DANGERS = { label: 'Dangers', path: '/live-danger-feed', icon: AlertTriangle, solid: DangerSolid };
const ALERTS = { label: 'Alerts', path: '/notifications', icon: Bell, solid: BellSolid };
const VOICE = { label: 'Voice settings', path: '/voice-settings', icon: Mic };
const PROFILE = { label: 'Profile', path: '/profile', icon: User };
export const ABOUT = { label: 'About the platform', path: '/about', icon: Info };

export const isResponder = (user) => user?.role === 'operator' || user?.role === 'admin';

/** main: always visible. more: behind "More" on phones. Responders answer alerts and have no SOS. */
export const getNavigation = (user) =>
  isResponder(user)
    ? { main: [HOME, ALERTS, DANGERS], more: [RIDE, VOICE, PROFILE, ABOUT] }
    : { main: [HOME, RIDE, DANGERS], more: [ALERTS, VOICE, PROFILE, ABOUT] };

/** Home and Ride fill the page area with a map and scroll by themselves. The rest scroll inside margins. */
export const hasOwnLayout = (pathname) => pathname === HOME.path || pathname === RIDE.path;

/** Pages that use the whole page area and scroll by themselves. */
export const fillsPage = (pathname) => hasOwnLayout(pathname) || pathname === DANGERS.path || pathname === ALERTS.path || pathname === VOICE.path || pathname === PROFILE.path || pathname.startsWith('/incident/');

export const getPageName = (pathname) => {
  if (pathname.startsWith('/incident/')) return 'Danger report';
  return [HOME, RIDE, DANGERS, ALERTS, VOICE, PROFILE, ABOUT].find((item) => item.path === pathname)?.label;
};
