import authApi from '../api/authApi';

// Helper to convert base64 VAPID public key to Uint8Array required by pushManager.subscribe
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const isSameKey = (used, key) => {
  const wanted = urlBase64ToUint8Array(key);
  const old = new Uint8Array(used || []);
  return old.length === wanted.length && old.every((byte, i) => byte === wanted[i]);
};

/** This phone's own push address, or undefined. */
export const getPushEndpoint = async () => {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    return (await registration?.pushManager?.getSubscription())?.endpoint;
  } catch {
    return undefined;
  }
};

export const subscribeToWebPushNotifications = async () => {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    console.warn('Web Push Notifications are not supported by this browser.');
    return { success: false, reason: 'unsupported' };
  }

  try {
    // 1. Request notification permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.warn('Notification permission was denied by user.');
      return { success: false, reason: 'permission_denied' };
    }

    // 2. Register Service Worker
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;

    // 3. A subscription only works with the key it was made with. When the server has a new key, subscribe again.
    const key = await authApi.getPushKey();
    if (!key) return { success: false, reason: 'not_configured' };

    let subscription = await registration.pushManager.getSubscription();
    if (subscription && !isSameKey(subscription.options.applicationServerKey, key)) {
      await subscription.unsubscribe();
      subscription = null;
    }
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });
    }

    // 4. Save pushSubscription object to backend user profile via authenticated authApi
    await authApi.subscribePush(subscription);

    console.log('✅ Web Push Notification subscription successfully registered!');
    return { success: true, subscription };
  } catch (err) {
    console.error('Failed to subscribe to Web Push Notifications:', err);
    return { success: false, error: err.message };
  }
};

export default { subscribeToWebPushNotifications };
