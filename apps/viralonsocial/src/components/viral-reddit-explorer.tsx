'use client';

import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { ViralResultCount, ViralSearch, ViralSelect } from '@/components/viral/viral-search-filters';
import { useInfiniteSlice } from '@/components/viral/use-infinite-slice';
import { formatCompactCount, type ViralRedditMeta, type ViralRedditPost } from '@/lib/viral';

type SortKey = 'score' | 'comments' | 'created';

const TYPE_LABELS: Record<string, string> = {
  image: 'Image',
  link: 'Link',
  text: 'Text',
  video: 'Video',
  gallery: 'Gallery',
};

export function ViralRedditExplorer() {
  const [meta, setMeta] = useState<ViralRedditMeta | null>(null);
  const [posts, setPosts] = useState<ViralRedditPost[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [subreddit, setSubreddit] = useState('');
  const [postType, setPostType] = useState('');
  const [sort, setSort] = useState<SortKey>('score');
  const [hideNsfw, setHideNsfw] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [metaRes, postsRes] = await Promise.all([
          fetch('/data/viral/reddit/meta.json'),
          fetch('/data/viral/reddit/posts.json'),
        ]);
        if (!metaRes.ok || !postsRes.ok) throw new Error('fetch');
        if (!cancelled) {
          setMeta((await metaRes.json()) as ViralRedditMeta);
          setPosts((await postsRes.json()) as ViralRedditPost[]);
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
    const q = query.trim().toLowerCase();
    let list = posts.filter((p) => {
      if (p.score < 100_000) return false;
      if (hideNsfw && p.nsfw) return false;
      if (subreddit && p.subreddit !== subreddit) return false;
      if (postType && p.type !== postType) return false;
      if (q && !p.title.toLowerCase().includes(q) && !(p.excerpt?.toLowerCase().includes(q))) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === 'score') return b.score - a.score;
      if (sort === 'comments') return b.comments - a.comments;
      return b.created.localeCompare(a.created);
    });
    return list;
  }, [posts, query, subreddit, postType, sort, hideNsfw]);

  const { visible, total, sentinelRef, hasMore } = useInfiniteSlice(filtered, [
    query,
    subreddit,
    postType,
    sort,
    hideNsfw,
  ]);

  const types = useMemo(() => {
    if (!posts) return [];
    return [...new Set(posts.map((p) => p.type))].sort();
  }, [posts]);

  if (failed) {
    return (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground sm:px-5">
        Could not load Reddit posts. Run <code className="text-xs">npm run build:viral-reddit</code> before deploy.
      </p>
    );
  }

  if (!meta || !posts) {
    return (
      <div className="flex min-h-[12rem] flex-col items-center justify-center gap-3 py-10" role="status" aria-live="polite">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/60" aria-hidden />
        <p className="text-xs font-medium text-muted-foreground">Loading Reddit posts…</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 px-4 py-4 sm:px-5">
      <p className="text-sm leading-relaxed text-muted-foreground">
        Threads from my scrape with at least 100,000 upvotes. Scores are fixed at crawl time, not live Reddit counts.
      </p>

      <ViralSearch id="viral-reddit-search" value={query} onChange={setQuery} placeholder="Search titles…" />

      <div className="flex flex-wrap gap-3">
        <ViralSelect
          id="viral-reddit-sort"
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as SortKey)}
          options={[
            { value: 'score', label: 'Upvotes' },
            { value: 'comments', label: 'Comments' },
            { value: 'created', label: 'Newest' },
          ]}
        />
        <ViralSelect
          id="viral-reddit-type"
          label="Type"
          value={postType}
          onChange={setPostType}
          options={[
            { value: '', label: 'All types' },
            ...types.map((t) => ({ value: t, label: TYPE_LABELS[t] ?? t })),
          ]}
        />
        <ViralSelect
          id="viral-reddit-sub"
          label="Subreddit"
          value={subreddit}
          onChange={setSubreddit}
          options={[
            { value: '', label: 'All subreddits' },
            ...meta.subreddits.slice(0, 120).map((s) => ({
              value: s.name,
              label: `r/${s.name}`,
            })),
          ]}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
        <input
          type="checkbox"
          checked={hideNsfw}
          onChange={(e) => setHideNsfw(e.target.checked)}
          className="rounded border-border"
        />
        Hide NSFW
      </label>

      <ViralResultCount shown={visible.length} total={total} />

      <div className="divide-y divide-border/30">
        {visible.map((post) => (
          <article key={post.id} className="space-y-2 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="font-semibold tabular-nums text-primary">{formatCompactCount(post.score)} upvotes</span>
              <span className="font-semibold text-foreground">r/{post.subreddit}</span>
              <span className="text-muted-foreground tabular-nums">{post.comments.toLocaleString()} comments</span>
              <span className="text-muted-foreground">{post.created}</span>
              <span className="text-muted-foreground">{TYPE_LABELS[post.type] ?? post.type}</span>
              {post.flair ? <span className="text-muted-foreground">{post.flair}</span> : null}
            </div>
            <h2 className="text-sm font-semibold leading-snug text-foreground text-pretty">{post.title}</h2>
            {post.excerpt ? (
              <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{post.excerpt}</p>
            ) : null}
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Open on Reddit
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