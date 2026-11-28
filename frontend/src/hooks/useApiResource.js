import { useCallback, useEffect, useState } from 'react';

/** After this long, loading states switch to "Waking up the server…" (research R14). */
export const SLOW_AFTER_MS = 5000;

/**
 * Fetch data from the backend when the view mounts and whenever `deps` change (FR-033).
 * There is deliberately no cache: the backend is the single source of truth (Principle II).
 */
export function useApiResource(fetcher, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [slow, setSlow] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true, error: null }));
    setSlow(false);
    const slowTimer = setTimeout(() => {
      if (active) setSlow(true);
    }, SLOW_AFTER_MS);

    fetcher()
      .then((data) => {
        if (active) setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (active) setState((previous) => ({ ...previous, loading: false, error }));
      })
      .finally(() => {
        clearTimeout(slowTimer);
        if (active) setSlow(false);
      });

    return () => {
      active = false;
      clearTimeout(slowTimer);
    };
    // The caller controls when to refetch through `deps`; `fetcher` is usually an inline closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, reloadToken]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  /** Update the shown data locally (used for optimistic status changes with rollback). */
  const setData = useCallback(
    (updater) =>
      setState((previous) => ({
        ...previous,
        data: typeof updater === 'function' ? updater(previous.data) : updater,
      })),
    [],
  );

  return { ...state, slow, reload, setData };
}
