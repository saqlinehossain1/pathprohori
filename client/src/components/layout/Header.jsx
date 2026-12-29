import React, { useContext, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';
import { SocketContext } from '../../context/SocketContext';
import { subscribeToWebPushNotifications } from '../../utils/pushNotifications';
import AssistantIcon from '../common/AssistantIcon';
import Logo from '../common/Logo';
import MicButton from './MicButton';
import { hasOwnLayout } from './navigation';
import StatusStrips from './StatusStrips';

/** Logo, assistant and mic on phones; on larger screens only the status lines. */
export const Header = ({ onAskAssistant }) => {
  const { user } = useContext(AuthContext);
  const { pathname } = useLocation();
  const { isConnected, activeTrip, latestEmergencyAlert, reopenGuardianEmergencyModal } = useContext(SocketContext);

  // Auto-subscribe web push notifications silently in the background on mount
  useEffect(() => {
    if (!user?._id) return;
    subscribeToWebPushNotifications().catch((err) =>
      console.warn('[Header Auto-Push] Background push check:', err.message)
    );
  }, [user?._id]);

  // An SOS from someone else stays one tap away until it is resolved.
  const canReopenSos =
    user &&
    latestEmergencyAlert &&
    (['guardian', 'operator', 'admin'].includes(user.role) ||
      String(user._id) !== String(latestEmergencyAlert.commuterId));

  return (
    <header className="relative z-30 shrink-0 pt-[env(safe-area-inset-top)] text-ink md:pt-0">
      <div className="flex h-14 items-center gap-1.5 pl-4 pr-3 min-[380px]:gap-2 md:hidden">
        <Link to="/" className="flex min-h-touch min-w-0 flex-1 items-center gap-2 rounded-control">
          <Logo />
        </Link>
        <button
          type="button"
          onClick={onAskAssistant}
          aria-label="Ask Prohori"
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-white shadow-raise transition-transform duration-quick ease-settle active:scale-[0.96]"
        >
          <AssistantIcon />
        </button>
        <MicButton className="flex min-h-touch shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-surface px-3 text-small min-[380px]:gap-2 min-[380px]:px-4 font-semibold text-ink shadow-raise active:bg-tint" />
      </div>
      <StatusStrips
        isConnected={isConnected}
        hasRide={Boolean(activeTrip) && !hasOwnLayout(pathname)}
        sosFrom={canReopenSos ? latestEmergencyAlert.commuterName || 'Someone' : null}
        onOpenSos={reopenGuardianEmergencyModal}
      />
    </header>
  );
};

export default Header;
