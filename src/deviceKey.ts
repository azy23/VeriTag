const DEVICE_KEY_STORAGE_KEY = 'veritag_device_key_v1';
const DEVICE_KEY_COOKIE_NAME = 'veritag_device_key_v1';
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

let memoryFallbackKey: string | null = null;

function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  return `vt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function readLocalStorage(): string | null {
  try {
    const value = window.localStorage.getItem(DEVICE_KEY_STORAGE_KEY);
    return value && value.trim().length > 0 ? value.trim() : null;
  } catch {
    return null;
  }
}

function writeLocalStorage(value: string): void {
  try {
    window.localStorage.setItem(DEVICE_KEY_STORAGE_KEY, value);
  } catch {
    // Ignore storage errors
  }
}

function readCookie(): string | null {
  try {
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const [rawName, ...rest] = part.trim().split('=');
      if (rawName === DEVICE_KEY_COOKIE_NAME) {
        const value = decodeURIComponent(rest.join('=')).trim();
        if (value.length > 0) return value;
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeCookie(value: string): void {
  try {
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${DEVICE_KEY_COOKIE_NAME}=${encodeURIComponent(value)}; Max-Age=${ONE_YEAR_SECONDS}; Path=/; SameSite=Lax${secure}`;
  } catch {
    // Ignore cookie errors
  }
}

export function getDeviceKey(): string {
  if (typeof window === 'undefined') {
    return 'server-unknown-device';
  }

  const existing = readLocalStorage() ?? readCookie() ?? memoryFallbackKey;
  if (existing) {
    memoryFallbackKey = existing;
    writeLocalStorage(existing);
    writeCookie(existing);
    return existing;
  }

  const generated = createUuid();
  memoryFallbackKey = generated;
  writeLocalStorage(generated);
  writeCookie(generated);
  return generated;
}