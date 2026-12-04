const ENC = new TextEncoder();
const DEC = new TextDecoder();
const PBKDF2_ITERATIONS = 310000;

const toB64 = (bytes: Uint8Array): string => {
  let s = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(s);
};

const fromB64 = (s: string): Uint8Array<ArrayBuffer> => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', ENC.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: salt as BufferSource, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

export interface EncryptedEnvelope {
  app: 'flow';
  version: number;
  enc: true;
  kdf: string;
  iter: number;
  salt: string;
  iv: string;
  data: string;
  exportedAt: string;
}

export function isEncryptedBackup(text: string): boolean {
  try {
    const d = JSON.parse(text) as Partial<EncryptedEnvelope>;
    return d.app === 'flow' && d.enc === true && typeof d.data === 'string' && typeof d.salt === 'string' && typeof d.iv === 'string';
  } catch {
    return false;
  }
}

export async function encryptBackupText(plain: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv as BufferSource }, key, ENC.encode(plain));
  const envelope: EncryptedEnvelope = {
    app: 'flow', version: 4, enc: true, kdf: 'PBKDF2-SHA256', iter: PBKDF2_ITERATIONS,
    salt: toB64(salt), iv: toB64(iv), data: toB64(new Uint8Array(cipher)),
    exportedAt: new Date().toISOString(),
  };
  return JSON.stringify(envelope);
}

export async function decryptBackupText(envelopeText: string, password: string): Promise<string> {
  const d = JSON.parse(envelopeText) as EncryptedEnvelope;
  const key = await deriveKey(password, fromB64(d.salt));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(d.iv) as BufferSource }, key, fromB64(d.data));
  return DEC.decode(plain);
}
