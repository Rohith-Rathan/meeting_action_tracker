const PERSON_TONES = ['indigo', 'rose', 'gold'];

/** Stable accent tone for a person's name (same hash as the mockup), case-insensitive. */
export function personColor(name = '') {
  const key = name.trim().toLowerCase();
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = (hash * 31 + key.charCodeAt(index)) >>> 0;
  }
  return PERSON_TONES[hash % PERSON_TONES.length];
}

export function initial(name = '') {
  return name.trim().charAt(0).toUpperCase() || '?';
}
