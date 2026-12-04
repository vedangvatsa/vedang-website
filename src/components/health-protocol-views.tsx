'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { HealthProtocolAuthorSelect } from '@/components/health-protocol-author-select';
import { HealthProtocolChecklist } from '@/components/health-protocol-checklist';
import { HealthProtocolLibrary } from '@/components/health-protocol-library';
import { HEALTH_PROTOCOL_CREATORS_LABEL } from '@/lib/health-protocols-data';
import { useHealthProtocolsData } from '@/components/use-health-protocols-data';

type View = 'checklist' | 'search';

export function HealthProtocolViews() {
  const [view, setView] = useState<View>('checklist');
  const [checklistAuthor, setChecklistAuthor] = useState('');
  const { protocols, loading } = useHealthProtocolsData();

  return (
    <div className="overflow-hidden rounded-[3px] border border-[#e3e3e0] bg-white dark:border-zinc-800 dark:bg-zinc-900/10">
      <p className="border-b border-[#e3e3e0] px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground dark:border-zinc-800 sm:px-5">
        Transcript index: timecoded quotes from {HEALTH_PROTOCOL_CREATORS_LABEL} on YouTube. Author, timestamp, and
        video title appear on each line; &ldquo;Watch&rdquo; opens that clip. This is not Bryan Johnson&apos;s Blueprint
        table below.
      </p>
      <div className="flex flex-col gap-2 border-b border-[#e3e3e0] px-4 pt-2 dark:border-zinc-800 sm:flex-row sm:items-end sm:justify-between sm:gap-x-4 sm:px-5">
        <div
          className="flex min-w-0 overflow-x-auto whitespace-nowrap scrollbar-none"
          role="tablist"
          aria-label="Browse protocols"
        >
          <button
            type="button"
            role="tab"
            id="health-protocol-tab-checklist"
            aria-selected={view === 'checklist'}
            aria-controls="health-protocol-panel-checklist"
            onClick={() => setView('checklist')}
            className={`mr-5 shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
              view === 'checklist'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Checklist
          </button>
          <button
            type="button"
            role="tab"
            id="health-protocol-tab-search"
            aria-selected={view === 'search'}
            aria-controls="health-protocol-panel-search"
            onClick={() => setView('search')}
            className={`shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
              view === 'search'
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Search
          </button>
        </div>
        <div
          className={`pb-2 sm:shrink-0 ${view === 'search' ? 'invisible pointer-events-none max-sm:hidden' : ''}`}
          aria-hidden={view === 'search'}
        >
          <HealthProtocolAuthorSelect
            id="health-protocol-author-filter"
            value={checklistAuthor}
            onChange={setChecklistAuthor}
          />
        </div>
      </div>

      {loading ? (
        <div
          className="flex min-h-[10rem] flex-col items-center justify-center px-4 py-10 sm:px-5"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="mb-3 h-6 w-6 animate-spin text-muted-foreground/60" aria-hidden />
          <p className="text-xs font-medium text-muted-foreground">Loading protocols…</p>
        </div>
      ) : (
        <>
          <div
            id="health-protocol-panel-checklist"
            role="tabpanel"
            aria-labelledby="health-protocol-tab-checklist"
            hidden={view !== 'checklist'}
            className="px-4 pb-4 pt-3 sm:px-5"
          >
            <HealthProtocolChecklist author={checklistAuthor} protocols={protocols} />
          </div>
          <div
            id="health-protocol-panel-search"
            role="tabpanel"
            aria-labelledby="health-protocol-tab-search"
            hidden={view !== 'search'}
            className="px-4 pb-4 pt-3 sm:px-5"
          >
            <HealthProtocolLibrary protocols={protocols} />
          </div>
        </>
      )}
    </div>
  );
}