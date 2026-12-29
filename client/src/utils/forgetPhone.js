import authApi from '../api/authApi';
import { flushOfflineQueue } from '../services/offlineQueueService';
import { clearQueuedPoints } from './offlineLocationQueueDb';

// Signing out must not hang on a weak connection.
const LONGEST_WAIT_MS = 4000;

const stopPush = async () => {
  const registration = await navigator.serviceWorker?.getRegistration();
  if (!registration) return;
  (await registration.getNotifications?.())?.forEach((notification) => notification.close());
  const subscription = await registration.pushManager?.getSubscription();
  // Ending it here works without a connection too: the address is dead from then on.
  if (subscription) await Promise.allSettled([subscription.unsubscribe(), authApi.unsubscribePush(subscription.endpoint)]);
};

/** Before signing out: sends the locations still waiting, ends the alerts on this phone and leaves nothing behind. */
export const forgetPhone = async () => {
  await Promise.race([
    Promise.allSettled([flushOfflineQueue(), stopPush()]),
    new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS)),
  ]);
  await clearQueuedPoints();
};
