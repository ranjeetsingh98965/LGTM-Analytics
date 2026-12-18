import { useCallback, useEffect, useState } from 'react';

/**
 * Runs `load` (a memoized function returning a promise) whenever it changes, keeping the last answer on screen
 * while a newer one loads and ignoring answers that arrive late. `setData` replaces the answer after a save.
 */
export default function useLoad(load) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ load: null, attempt: -1, data: null, error: null });

  useEffect(() => {
    let isCurrent = true;
    load()
      .then((data) => isCurrent && setState({ load, attempt, data, error: null }))
      .catch((error) => isCurrent && setState((before) => ({ ...before, load, attempt, error: error.message })));
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);
  const setData = useCallback((data) => setState((before) => ({ ...before, data })), []);

  return {
    data: state.data,
    error: state.error,
    loading: state.load !== load || state.attempt !== attempt,
    reload,
    setData,
  };
}
