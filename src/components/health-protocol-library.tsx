'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ExternalLink, Loader2, Search, X } from 'lucide-react';
import {
  HEALTH_PROTOCOL_AUTHORS,
  HEALTH_PROTOCOL_CATEGORIES,
  normalizeHealthProtocolCategory,
} from '@/lib/health-protocols-data';

export interface HealthProtocolEntry {
  text: string;
  quote: string;
  timestamp: string;
  seconds: number;
  url: string;
  video_id: string;
  video_title: string;
  author: string;
  category: string;
}

const CHUNK = 40;

export function HealthProtocolLibrary({ protocols }: { protocols: HealthProtocolEntry[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [author, setAuthor] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(CHUNK);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return protocols.filter((p) => {
      if (category && normalizeHealthProtocolCategory(p.category) !== category) return false;
      if (author && p.author !== author) return false;
      if (!q) return true;
      const cat = normalizeHealthProtocolCategory(p.category);
      const haystack = `${p.text} ${p.quote} ${p.video_title} ${cat} ${p.author}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [protocols, query, category, author]);

  useEffect(() => {
    setVisibleLimit(CHUNK);
  }, [query, category, author]);

  const loadMore = useCallback(() => {
    setVisibleLimit((prev) => Math.min(prev + CHUNK, filtered.length));
  }, [filtered.length]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, filtered.length, visibleLimit]);

  const visible = filtered.slice(0, visibleLimit);

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/60" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search quotes, video titles, or categories…"
            className="w-full pl-10 pr-10 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-sm focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded-full text-muted-foreground transition-colors"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[160px]">
            <label htmlFor="health-protocol-category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="health-protocol-category-filter"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full pl-3.5 pr-9 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-xs font-semibold text-foreground/90 appearance-none cursor-pointer focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors"
            >
              <option value="">All categories</option>
              {HEALTH_PROTOCOL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <ChevronDown
              className="absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 pointer-events-none text-muted-foreground/70"
              aria-hidden
            />
          </div>
          <div className="relative w-full sm:flex-1 sm:min-w-[160px]">
            <label htmlFor="health-protocol-library-author-filter" className="sr-only">
              Filter by source
            </label>
            <select
              id="health-protocol-library-author-filter"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className="w-full pl-3.5 pr-9 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-xs font-semibold text-foreground/90 appearance-none cursor-pointer focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors"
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
        </div>

      </div>

      <div className="divide-y divide-border/30">
        {visible.map((p, i) => (
          <article key={`${p.video_id}-${p.seconds}-${i}`} className="py-2 space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-mono text-muted-foreground">{p.timestamp}</span>
              <span className="font-semibold text-foreground">{p.author}</span>
              <span className="text-muted-foreground">{normalizeHealthProtocolCategory(p.category)}</span>
            </div>
            <blockquote className="mx-auto max-w-2xl text-sm text-foreground/90 border-l-2 border-border/40 pl-3 leading-relaxed text-pretty">
              &ldquo;{p.quote || p.text}&rdquo;
            </blockquote>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground line-clamp-1">{p.video_title}</span>
              <Link
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline shrink-0"
              >
                Watch at {p.timestamp}
                <ExternalLink className="h-3 w-3" aria-hidden />
              </Link>
            </div>
          </article>
        ))}
      </div>

      {visible.length < filtered.length && (
        <div ref={sentinelRef} className="flex justify-center py-6">
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground/50" />
        </div>
      )}

      {filtered.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No protocols match these filters.</p>
      )}
    </div>
  );
}