"use client";

import { useCallback, useEffect, useState, type DependencyList } from "react";

import { errorMessage } from "@/lib/api";

interface AsyncState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * Runs an async function (usually an API call) and tracks loading / error / data.
 * Re-runs whenever `deps` change, or when `reload()` is called.
 *
 *   const { data, loading, error, reload } = useAsync(() => api.services.list({ page }), [page]);
 */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false; // ignore results of an outdated request
    const run = async () => {
      setState((s) => ({ ...s, loading: true, error: null }));
      try {
        const data = await fn();
        if (!cancelled) setState({ data, error: null, loading: false });
      } catch (err) {
        if (!cancelled) setState((s) => ({ ...s, error: errorMessage(err), loading: false }));
      }
    };
    run();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), []);

  return { ...state, reload, setData };
}