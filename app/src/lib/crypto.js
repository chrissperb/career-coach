// Zero-knowledge key encryption using WebCrypto only (no deps).
// The API key is encrypted in the browser with a passphrase the user alone knows;
// only ciphertext (+ iv + salt) is ever stored server-side. No key recovery: forget
// the passphrase and the stored key must be re-entered.

const PBKDF2_ITERATIONS = 310_000
const enc = new TextEncoder()
const dec = new TextDecoder()

const toB64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromB64 = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0))

async function deriveKey(passphrase, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(passphrase), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

// → { ciphertext, iv, salt } (all base64)
export async function encryptSecret(plaintext, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(passphrase, salt)
  const buf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(plaintext))
  return { ciphertext: toB64(buf), iv: toB64(iv), salt: toB64(salt) }
}

// Throws if the passphrase is wrong (AES-GCM auth tag fails).
export async function decryptSecret({ ciphertext, iv, salt }, passphrase) {
  const key = await deriveKey(passphrase, fromB64(salt))
  const buf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromB64(iv) },
    key,
    fromB64(ciphertext),
  )
  return dec.decode(buf)
}

export const cryptoSupported = typeof crypto !== 'undefined' && !!crypto.subtle
