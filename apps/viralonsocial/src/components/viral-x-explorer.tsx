'use client';

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { ViralResultCount, ViralSearch, ViralSelect } from '@/components/viral/viral-search-filters';
import { useInfiniteSlice } from '@/components/viral/use-infinite-slice';
import {
  cleanTweetText,
  formatBaseline,
  formatCompactCount,
  formatXMultiple,
  type ViralXMeta,
  type ViralXPost,
} from '@/lib/viral';

type SortKey = 'multiple' | 'likes' | 'newest';

export function ViralXExplorer() {
  const [meta, setMeta] = useState<ViralXMeta | null>(null);
  const [posts, setPosts] = useState<ViralXPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('multiple');
  const [minX, setMinX] = useState('10');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [metaRes, postsRes] = await Promise.all([
          fetch('/data/viral/x/meta.json'),
          fetch('/data/viral/x/posts.json'),
        ]);
        if (!metaRes.ok || !postsRes.ok) throw new Error('fetch');
        if (!cancelled) {
          setMeta((await metaRes.json()) as ViralXMeta);
          setPosts((await postsRes.json()) as ViralXPost[]);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    if (!posts) return [];
    const floor = Number(minX) || 10;
    const q = query.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (p.multiple < floor) return false;
      if (!q) return true;
      const hay = `${p.handle} ${p.name} ${p.text} ${p.format || ''}`.toLowerCase();
      return hay.includes(q);
    });
    list = [...list].sort((a, b) => {
      if (sort === 'multiple') return b.multiple - a.multiple;
      if (sort === 'likes') return b.likes - a.likes;
      return b.postedAt.localeCompare(a.postedAt);
    });
    return list;
  }, [posts, query, sort, minX]);

  const { visible, total, sentinelRef, hasMore } = useInfiniteSlice(filtered, [query, sort, minX]);

  if (failed) {
    return (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground sm:px-5">
        Could not load X posts. Run <code className="text-xs">npm run build:viral-x</code> before deploy.
      </p>
    );
  }

  if (!meta || !posts) {
    return (
      <div className="flex min-h-[12rem] flex-col items-center justify-center gap-3 py-10" role="status" aria-live="polite">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/60" aria-hidden />
        <p className="text-xs font-medium text-muted-foreground">Loading X posts…</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 py-4 sm:px-5">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Posts that beat the author&apos;s usual engagement. Sorted for outlier score by default; open the thread on X for
        the full post.
      </p>

      <ViralSearch id="viral-x-search" value={query} onChange={setQuery} placeholder="Search posts or @handles…" />

      <div className="flex flex-wrap gap-3">
        <ViralSelect
          id="viral-x-sort"
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as SortKey)}
          options={[
            { value: 'multiple', label: 'Outlier score' },
            { value: 'likes', label: 'Most liked' },
            { value: 'newest', label: 'Newest' },
          ]}
        />
        <ViralSelect
          id="viral-x-min"
          label="Min outlier"
          value={minX}
          onChange={setMinX}
          options={[
            { value: '10', label: '10× usual+' },
            { value: '25', label: '25× usual+' },
            { value: '50', label: '50× usual+' },
            { value: '100', label: '100× usual+' },
            { value: '5', label: '5× usual+' },
          ]}
        />
      </div>

      <ViralResultCount shown={visible.length} total={total} />

      <div className="divide-y divide-border/30">
        {visible.map((post) => (
          <article key={post.id} className="space-y-2 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold tabular-nums text-primary">{formatXMultiple(post.multiple)} usual</span>
              <span className="font-semibold text-foreground">@{post.handle}</span>
              <span className="text-muted-foreground tabular-nums">{formatCompactCount(post.likes)} likes</span>
              <span className="text-muted-foreground">vs {formatBaseline(post.baselineMedian)} typical</span>
              <span className="text-muted-foreground">
                {new Date(post.postedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
            </div>
            <blockquote className="border-l-2 border-border/40 pl-3 text-sm leading-relaxed text-foreground/90 text-pretty">
              {cleanTweetText(post.text)}
            </blockquote>
            {post.format ? (
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground/80">Format:</span> {post.format}
              </p>
            ) : null}
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Open on X
              <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          </article>
        ))}
      </div>

      {total === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No posts match these filters.</p> : null}

      {hasMore ? (
        <div ref={sentinelRef} className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground/50" aria-hidden />
        </div>
      ) : null}
    </div>
  );
}