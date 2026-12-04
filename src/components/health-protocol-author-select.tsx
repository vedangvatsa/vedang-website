'use client';

import { ChevronDown } from 'lucide-react';
import { HEALTH_PROTOCOL_AUTHORS } from '@/lib/health-protocols-data';

interface HealthProtocolAuthorSelectProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
}

export function HealthProtocolAuthorSelect({ id, value, onChange }: HealthProtocolAuthorSelectProps) {
  return (
    <div className="relative w-full sm:inline-block sm:w-auto sm:max-w-full sm:shrink-0">
      <label htmlFor={id} className="sr-only">
        Filter by source
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-w-[9.5rem] max-w-full sm:max-w-[16rem] pl-3.5 pr-9 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-xs font-semibold text-foreground/90 appearance-none cursor-pointer focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors"
      >
        <option value="">All sources</option>
        {HEALTH_PROTOCOL_AUTHORS.map((a) => (
          <option key={a} value={a}>
            {a}
          </option>
        ))}
      </select>
      <ChevronDown
        className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 pointer-events-none text-muted-foreground/70"
        aria-hidden
      />
    </div>
  );
}