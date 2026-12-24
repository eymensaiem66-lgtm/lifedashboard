// Custom backgrounds stay on this device (they can be large). Avatars are shrunk so they can sync.
const open = () => new Promise((ok, no) => { const r = indexedDB.open('lifedeck-media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('m', mode), r = f(t.objectStore('m')); t.oncomplete = () => { ok(r.result); db.close(); }; t.onerror = () => no(t.error); }); };
export const media = { keys: () => run('readonly', (s) => s.getAllKeys()).catch(() => []),  get: (k) => run('readonly', (s) => s.get(k)).catch(() => null), set: (k, v) => run('readwrite', (s) => s.put(v, k)), del: (k) => run('readwrite', (s) => s.delete(k)) };
export async function photoFrom(file) {
  const b = await createImageBitmap(file).catch(() => { throw new Error('That image could not be opened.'); }), k = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', .85));
}
export async function avatarFrom(file) {
  if (!file.type.startsWith('image/')) throw new Error('Pick an image file.');
  if (file.type === 'image/gif' && file.size < 400000) return new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
  const b = await createImageBitmap(file).catch(() => { throw new Error('That image could not be opened.'); }), n = Math.min(b.width, b.height), c = document.createElement('canvas');
  c.width = c.height = 256; c.getContext('2d').drawImage(b, (b.width - n) / 2, (b.height - n) / 2, n, n, 0, 0, 256, 256);
  return c.toDataURL('image/jpeg', .85);
}
