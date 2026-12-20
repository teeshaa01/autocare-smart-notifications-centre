import api from './api';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function isPushSupported() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

export async function getPushSystemStatus() {
  const { data } = await api.get('/push/status');
  return data.data;
}

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return null;
  return navigator.serviceWorker.register('/sw.js');
}

export async function subscribeBrowserPush() {
  if (!isPushSupported()) {
    throw new Error('Your browser does not support Web Push notifications.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error('Browser notification permission was denied.');
  }

  const { data } = await api.get('/push/vapid-public-key');
  if (!data.data.configured || !data.data.publicKey) {
    return {
      status: 'simulated',
      message: 'Service worker ready. VAPID keys are not configured on server, so push stays in simulated mode.',
    };
  }

  const registration = await registerServiceWorker();
  await navigator.serviceWorker.ready;

  let subscription = await registration.pushManager.getSubscription();
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(data.data.publicKey),
    });
  }

  await api.post('/push/subscribe', subscription.toJSON());
  return {
    status: 'subscribed',
    message: 'Browser push notifications enabled and registered.',
  };
}

export async function unsubscribeBrowserPush() {
  if (!isPushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/sw.js');
  if (!registration) return;

  const subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    const endpoint = subscription.endpoint;
    await subscription.unsubscribe();
    await api.delete('/push/unsubscribe', { data: { endpoint } });
  }
}
