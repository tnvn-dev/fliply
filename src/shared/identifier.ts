// Works on local HTTP networks as well as secure origins.
export function createId(prefix: 'deck' | 'card' | 'photo') {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return prefix + '-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}
