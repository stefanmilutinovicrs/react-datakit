import { useCallback, useRef, type Ref, type RefCallback } from 'react';

/** Attaches `ref` and returns what detaches it: the cleanup a callback ref returned (React 19), or a call with null. */
function attachRef<T>(ref: Ref<T> | undefined, value: T): () => void {
  if (typeof ref === 'function') {
    const cleanup: unknown = ref(value);
    return typeof cleanup === 'function' ? (cleanup as () => void) : () => void ref(null);
  }
  if (!ref) return () => {};
  ref.current = value;
  return () => {
    ref.current = null;
  };
}

/** Combines two refs (callback or object) into one callback ref. */
export function useMergedRefs<T>(a: Ref<T> | undefined, b: Ref<T> | undefined): RefCallback<T> {
  const detach = useRef<(() => void)[]>([]);
  return useCallback(
    // Returns no cleanup, because React 18 warns about a ref that does; both versions then detach with null.
    (value: T | null) => {
      for (const run of detach.current) run();
      detach.current = value === null ? [] : [attachRef(a, value), attachRef(b, value)];
    },
    [a, b],
  );
}
