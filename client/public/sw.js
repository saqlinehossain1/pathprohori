/* PATHPROHORI Service Worker for Browser Web Push Notifications */

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', function (event) {
  let data = {
    title: 'Path Prohori',
    body: 'নতুন সতর্কতা আছে। New alert, tap to see it.',
    icon: '/logo.png',
    url: '/',
  };

  if (event.data) {
    try {
      data = event.data.json();
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const targetUrl = data.data?.url || data.url || '/';

  const options = {
    body: data.body,
    icon: data.icon || '/logo.png',
    badge: data.badge || '/logo.png',
    tag: data.tag || `emergency-alert-${Date.now()}`,
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 100, 300, 100, 300],
    data: {
      url: targetUrl,
    },
    actions: [
      { action: 'open_app', title: 'দেখুন / Open' },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  const rawUrl = event.notification.data?.url || event.notification.data?.data?.url || '/';
  const targetUrl = new URL(rawUrl, self.location.origin).href;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      // 1. If an open tab already matches targetUrl, focus it
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus();
        }
      }

      // 2. Try focusing an existing origin tab and navigating it, falling back to openWindow on mobile
      for (let i = 0; i < clientList.length; i++) {
        const client = clientList[i];
        if (client.url && client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client
            .focus()
            .then(function (focusedClient) {
              const target = focusedClient || client;
              if ('navigate' in target) {
                return target.navigate(targetUrl).catch(function () {
                  return clients.openWindow ? clients.openWindow(targetUrl) : null;
                });
              }
              return clients.openWindow ? clients.openWindow(targetUrl) : null;
            })
            .catch(function () {
              return clients.openWindow ? clients.openWindow(targetUrl) : null;
            });
        }
      }

      // 3. Otherwise open a new window/tab directly at targetUrl
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});

