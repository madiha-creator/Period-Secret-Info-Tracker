// Tracker data is encrypted with the PIN and kept only on this phone.
const enc = new TextEncoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(pin, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(pin, data) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFrom(pin, salt), enc.encode(JSON.stringify(data)));
  return JSON.stringify({ salt: b64(salt), iv: b64(iv), data: b64(out) });
}
// Returns null for a wrong PIN.
export async function open(pin, box) {
  try {
    const { salt, iv, data } = JSON.parse(box);
    const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await keyFrom(pin, unb64(salt)), unb64(data));
    return JSON.parse(new TextDecoder().decode(out));
  } catch { return null; }
}
