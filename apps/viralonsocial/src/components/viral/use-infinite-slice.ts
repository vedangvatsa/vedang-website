'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const CHUNK = 40;

export function useInfiniteSlice<T>(items: T[], resetDeps: unknown[]) {
  const [visibleLimit, setVisibleLimit] = useState(CHUNK);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleLimit(CHUNK);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, resetDeps);

  const loadMore = useCallback(() => {
    setVisibleLimit((prev) => Math.min(prev + CHUNK, items.length));
  }, [items.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || visibleLimit >= items.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: '240px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, items.length, visibleLimit]);

  return {
    visible: items.slice(0, visibleLimit),
    total: items.length,
    sentinelRef,
    hasMore: visibleLimit < items.length,
  };
}