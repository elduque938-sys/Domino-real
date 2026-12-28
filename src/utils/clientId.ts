const CLIENT_ID_KEY = 'domino-real-client-id';

export function getOrCreateClientId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `dr-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `dr-${Math.random().toString(36).slice(2, 10)}`;
  }
}
