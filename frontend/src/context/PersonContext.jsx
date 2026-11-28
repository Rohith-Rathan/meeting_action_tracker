import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { setPersonNameGetter } from '../services/apiClient';

/** The only browser storage MAT uses: the current person's name for this tab (research R10). */
export const PERSON_STORAGE_KEY = 'mat.personName';

const PersonContext = createContext(null);

function readStoredName() {
  try {
    return window.sessionStorage.getItem(PERSON_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredName(name) {
  try {
    if (name) window.sessionStorage.setItem(PERSON_STORAGE_KEY, name);
    else window.sessionStorage.removeItem(PERSON_STORAGE_KEY);
  } catch {
    // Storage can be unavailable (private mode); the name then lasts until refresh.
  }
}

export function cleanName(raw) {
  return raw.trim().replace(/\s+/g, ' ');
}

export function PersonProvider({ children }) {
  const [personName, setPersonName] = useState(readStoredName);
  const nameRef = useRef(personName);
  nameRef.current = personName;

  // Register synchronously during the first render so children's first requests carry the name.
  useState(() => setPersonNameGetter(() => nameRef.current));

  const setPerson = useCallback((name) => {
    const cleaned = cleanName(name);
    nameRef.current = cleaned;
    writeStoredName(cleaned);
    setPersonName(cleaned);
  }, []);

  const clearPerson = useCallback(() => {
    nameRef.current = null;
    writeStoredName(null);
    setPersonName(null);
  }, []);

  const value = useMemo(
    () => ({ personName, setPerson, clearPerson }),
    [personName, setPerson, clearPerson],
  );
  return <PersonContext.Provider value={value}>{children}</PersonContext.Provider>;
}

export function usePerson() {
  const context = useContext(PersonContext);
  if (!context) throw new Error('usePerson must be used inside <PersonProvider>');
  return context;
}
