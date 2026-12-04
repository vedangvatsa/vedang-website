'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, ExternalLink } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  HEALTH_PROTOCOL_CATEGORIES,
  normalizeHealthProtocolCategory,
} from '@/lib/health-protocols-data';
import type { HealthProtocolEntry } from '@/components/health-protocol-library';

const STORAGE_KEY = 'health-protocols-checked-v1';
const PAGE_SIZE = 25;

function protocolId(p: HealthProtocolEntry): string {
  return `${p.video_id}:${p.seconds}`;
}

export function HealthProtocolChecklist({
  author,
  protocols,
}: {
  author: string;
  protocols: HealthProtocolEntry[];
}) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [expandedCounts, setExpandedCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setChecked(new Set(JSON.parse(raw) as string[]));
    } catch {
      /* ignore */
    }
  }, []);

  const persistChecked = useCallback((next: Set<string>) => {
    setChecked(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      /* ignore */
    }
  }, []);

  const toggleChecked = (id: string) => {
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    persistChecked(next);
  };

  const filtered = useMemo(() => {
    if (!author) return protocols;
    return protocols.filter((p) => p.author === author);
  }, [protocols, author]);

  const byCategory = useMemo(() => {
    const map = new Map<string, HealthProtocolEntry[]>();
    for (const cat of HEALTH_PROTOCOL_CATEGORIES) {
      map.set(cat, []);
    }
    for (const p of filtered) {
      const cat = normalizeHealthProtocolCategory(p.category);
      const list = map.get(cat);
      if (list) list.push(p);
      else {
        const extra = map.get('General Health') ?? [];
        extra.push(p);
        map.set('General Health', extra);
      }
    }
    return HEALTH_PROTOCOL_CATEGORIES.map((category) => ({
      category,
      items: map.get(category) ?? [],
    })).filter((g) => g.items.length > 0);
  }, [filtered]);

  return (
    <div className="space-y-2">
      {checked.size > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => persistChecked(new Set())}
            className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Clear marks
          </button>
        </div>
      )}

      <Accordion
        type="multiple"
        defaultValue={[]}
        className="w-full divide-y divide-border/30"
      >
        {byCategory.map(({ category, items }) => {
          const limit = expandedCounts[category] ?? PAGE_SIZE;
          const visible = items.slice(0, limit);
          const catDone = items.filter((p) => checked.has(protocolId(p))).length;

          return (
            <AccordionItem key={category} value={category} className="border-none">
              <AccordionTrigger className="text-left py-2 hover:no-underline">
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="font-semibold text-foreground">{category}</span>
                  <span className="text-xs font-normal text-muted-foreground">
                    {items.length} quotes
                    {catDone > 0 ? ` · ${catDone} done` : ''}
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="pb-2">
                <ul className="space-y-0">
                  {visible.map((p) => {
                    const id = protocolId(p);
                    const isDone = checked.has(id);
                    return (
                      <li
                        key={id}
                        className="flex gap-2 py-1.5 border-t border-border/20 first:border-t-0 text-sm"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChecked(id)}
                          aria-label={isDone ? 'Mark not done' : 'Mark done'}
                          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                        >
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-sm border transition-colors ${
                              isDone
                                ? 'bg-primary border-primary text-primary-foreground'
                                : 'border-border/60 hover:border-foreground/40'
                            }`}
                            aria-hidden
                          >
                            {isDone ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
                          </span>
                        </button>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p
                            className={`max-w-2xl leading-snug text-pretty ${
                              isDone ? 'text-muted-foreground line-through' : 'text-foreground/90'
                            }`}
                          >
                            &ldquo;{p.quote || p.text}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                            <span>{p.author}</span>
                            <span aria-hidden>·</span>
                            <span className="font-mono">{p.timestamp}</span>
                            <span aria-hidden>·</span>
                            <span className="line-clamp-1">{p.video_title}</span>
                            <Link
                              href={p.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-primary hover:underline"
                            >
                              Watch at {p.timestamp}
                              <ExternalLink className="h-3 w-3" aria-hidden />
                            </Link>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {items.length > limit && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedCounts((prev) => ({
                        ...prev,
                        [category]: (prev[category] ?? PAGE_SIZE) + PAGE_SIZE,
                      }))
                    }
                    className="mt-3 text-xs font-medium text-primary hover:underline"
                  >
                    Show {Math.min(PAGE_SIZE, items.length - limit)} more in {category} (
                    {items.length - limit} remaining)
                  </button>
                )}
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    </div>
  );
}