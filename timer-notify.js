// Persistent timer notifications via the service worker (works on Android Chrome; iOS only when installed to the Home Screen).
// The page updates the notification each second while alive; once closed, the notification stays with the last
// text, so it always includes the absolute end time.
window.TimerNotify = (() => {
  const supported = 'Notification' in window && 'serviceWorker' in navigator;
  const ready = supported ? navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).catch(() => null) : Promise.resolve(null);
  const clock = ms => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  let lastKey = '';

  // Must be called from a user gesture.
  function enable() {
    if (supported && Notification.permission === 'default') Notification.requestPermission();
  }

  async function show({ tag, title, body, endsAtWallMs, done = false }) {
    if (!supported || Notification.permission !== 'granted') return;
    const key = `${tag}|${title}|${body}|${done}`;
    if (key === lastKey) return;
    lastKey = key;
    const reg = await ready;
    if (!reg) return;
    const text = endsAtWallMs && !done ? `${body}\nEnds at ${clock(endsAtWallMs)}` : body;
    reg.showNotification(title, {
      body: text,
      tag,
      renotify: done,
      silent: !done,
      requireInteraction: true,
      vibrate: done ? [200, 100, 200] : undefined,
      data: { url: location.href },
    });
  }

  async function close(tag) {
    lastKey = '';
    const reg = await ready;
    if (!reg) return;
    (await reg.getNotifications({ tag })).forEach(n => n.close());
  }

  return { enable, show, close };
})();
