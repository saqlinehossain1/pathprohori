// Preview only. Must be the first import: it takes away every way to reach the real server before the app loads,
// and stands in for the phone parts that the preview browser blocks (location, microphone).
export const params = new URLSearchParams(location.search);
export const state = params.get('s') || 'idle';

// The real app on this address keeps its own sign-in, so nothing here reads or writes the real storage.
const memory = new Map(state === 'signin' ? [] : [['pathprohori_token', state]]);
if (params.has('theme')) memory.set('pathprohori_theme', params.get('theme'));
Storage.prototype.getItem = (key) => (memory.has(key) ? memory.get(key) : null);
Storage.prototype.setItem = (key, value) => void memory.set(key, String(value));
Storage.prototype.removeItem = (key) => void memory.delete(key);

const here = { coords: { latitude: 23.7583, longitude: 90.3893, accuracy: 9, speed: 4 }, timestamp: Date.now() };
const locate = (ok, fail) => {
  if (state !== 'lost') setTimeout(() => (state === 'off' ? fail?.({ code: 1, PERMISSION_DENIED: 1 }) : ok({ ...here, timestamp: Date.now() })), 50);
  return 1;
};
Object.defineProperty(navigator, 'geolocation', { value: { watchPosition: locate, getCurrentPosition: locate, clearWatch() {} } });

// What the phone was asked to allow. Asking for the location allows it, as a tap on "Allow" would.
let place = { new: 'prompt', off: 'denied' }[state] || 'granted';
const microphone = { new: 'prompt', micblocked: 'denied' }[state] || 'granted';
if (navigator.permissions) navigator.permissions.query = async ({ name }) => ({ state: name === 'geolocation' ? place : microphone, addEventListener() {}, removeEventListener() {} });

// Looks like it is listening, but hears only what a check gives it with previewHear.
class QuietEar {
  start() {
    window.previewHear = (words) => this.onresult?.({ results: [[{ transcript: words }]] });
    setTimeout(() => (state === 'micblocked' ? this.onerror?.({ error: 'not-allowed' }) : this.onstart?.()), 50);
  }
  stop() { setTimeout(() => this.onend?.(), 50); }
  abort() { this.stop(); }
}
window.SpeechRecognition = window.webkitSpeechRecognition = state === 'nomic' ? undefined : QuietEar;
if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('Preview', 'NotAllowedError'));
Object.defineProperty(navigator, 'serviceWorker', { value: undefined });
navigator.sendBeacon = () => true;
navigator.getBattery = async () => ({ level: state === 'battery' ? 0.12 : 0.8, charging: false, addEventListener() {}, removeEventListener() {} });

// No live connection and no requests to our own server. Vite's page reload socket still works.
const RealSocket = window.WebSocket;
window.WebSocket = function PreviewSocket(url, ...rest) {
  if (new URL(url, location.href).port === location.port) return new RealSocket(url, ...rest);
  return { send() {}, close() {}, addEventListener() {}, removeEventListener() {} };
};
window.XMLHttpRequest = class { open() {} send() {} abort() {} setRequestHeader() {} getAllResponseHeaders() { return ''; } };
const realFetch = window.fetch.bind(window);
window.fetch = (input, options) => {
  const url = new URL(input?.url || input, location.href);
  const isOurs = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) || url.pathname.startsWith('/api');
  // For the automatic check: no requests to the public map services.
  if (params.has('offline') && !isOurs) {
    const answer = /search/.test(url.pathname)
      ? state === 'fail' ? null : url.searchParams.get('q') === 'zzz' ? [] : [{ place_id: 1, display_name: 'Shahbagh, Ward 21, Dhaka, Bangladesh', lat: '23.738', lon: '90.395' }]
      : { routes: [] };
    return answer ? Promise.resolve(new Response(JSON.stringify(answer))) : Promise.reject(new TypeError('Sample failure'));
  }
  return isOurs ? Promise.reject(new TypeError('Blocked in the preview')) : realFetch(input, options);
};
