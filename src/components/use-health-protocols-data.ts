'use client';

import { useEffect, useState } from 'react';
import type { HealthProtocolEntry } from '@/components/health-protocol-library';

export function useHealthProtocolsData() {
  const [protocols, setProtocols] = useState<HealthProtocolEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch('/health-protocols-data.json')
      .then((res) => res.json())
      .then((data: HealthProtocolEntry[]) => {
        if (!cancelled) {
          setProtocols(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { protocols, loading };
}