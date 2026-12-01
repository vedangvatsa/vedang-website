'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface TopEntry {
  rank: number;
  domain: string;
  score: number;
  grade: string;
  layers: Record<string, number>;
  scannedAt: string;
  tier: number;
  icon: string | null;
}

interface Summary {
  snapshotEnd: string | null;
  domainsAttempted: number;
  domainsScored: number;
  meanScore: number;
  medianScore: number;
  adoption: Record<string, { pass: number; n: number; share: number }>;
}

const TARGET_N = 50000;

function gradeClass(grade: string): string {
  if (grade === 'A+' || grade === 'A') return 'text-emerald-600';
  if (grade === 'B') return 'text-teal-600';
  if (grade === 'C') return 'text-amber-600';
  return 'text-red-500';
}

function DomainIcon({ domain, file }: { domain: string; file: string | null }) {
  const [stage, setStage] = useState<'file' | 'google' | 'letter'>(file ? 'file' : 'google');

  if (stage === 'letter') {
    return (
      <span className="w-4 h-4 min-w-[16px] min-h-[16px] max-w-[16px] max-h-[16px] rounded bg-muted text-[10px] font-semibold text-muted-foreground shrink-0 select-none flex items-center justify-center">
        {domain.charAt(0).toUpperCase()}
      </span>
    );
  }

  const src = stage === 'file' && file
    ? `/data/leaderboard/favicons/${file}`
    : `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;

  return (
    <div className="w-4 h-4 min-w-[16px] min-h-[16px] max-w-[16px] max-h-[16px] rounded-sm shrink-0 overflow-hidden flex items-center justify-center bg-muted/20">
      <img
        src={src}
        alt=""
        width={16}
        height={16}
        loading="lazy"
        onError={() => {
          if (stage === 'file') setStage('google');
          else setStage('letter');
        }}
        className="w-full h-full object-contain max-w-full max-h-full block"
      />
    </div>
  );
}

export function LeaderboardSection() {
  const ref = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [top, setTop] = useState<TopEntry[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<[string, number, string, number, string, string | null][] | null>(null);
  const [indexLoading, setIndexLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const topRes = await fetch('/data/leaderboard/top500.json');
        if (!topRes.ok) throw new Error('top500');
        const t = await topRes.json();
        if (!cancelled) {
          setTop(t);
          setFailed(false);
        }
      } catch {
        if (!cancelled) setFailed(true);
        return;
      }
      try {
        const summaryRes = await fetch('/data/leaderboard/summary.json');
        if (summaryRes.ok) {
          const s = await summaryRes.json();
          if (!cancelled) setSummary(s);
        }
      } catch {
        /* summary is optional; list still renders from top500 */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function onSearch(q: string) {
    setQuery(q);
    if (!index && !indexLoading && q.trim().length >= 2) {
      setIndexLoading(true);
      fetch('/data/leaderboard/index.json')
        .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
        .then((d) => setIndex(d))
        .catch(() => setFailed(true))
        .finally(() => setIndexLoading(false));
    }
  }

  const results = query.trim().length >= 2 && index
    ? index.filter(([d]) => d.includes(query.trim().toLowerCase())).slice(0, 50)
    : null;
  const visible = top.slice(0, expanded ? 500 : 100);
  const visibleTotal = top.length;
  const partial = summary && summary.domainsScored < TARGET_N;

  return (
    <div ref={ref} className="text-xs space-y-4 pt-4 border-t border-border">
      <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
        LEADERBOARD: <span className="font-normal normal-case text-muted-foreground">Top 500 domains ranked by Agent Readiness Score (0–100).</span>
      </h3>
      {failed && (
        <p className="text-xs text-muted-foreground">Leaderboard data is not published yet.</p>
      )}

      <div className="space-y-2">
        <input
          value={query}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search scored domains (min 2 chars)"
          className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs outline-none focus:border-foreground"
          type="search"
        />
        {indexLoading && <p className="text-muted-foreground">Loading domain index…</p>}
        {results && (
          <p className="text-muted-foreground">
            {results.length === 0 ? 'No matches' : `${results.length} matches:`}
          </p>
        )}
        {results && results.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1">
            {results.map(([d, s, g, , , ic]) => (
              <div
                key={d}
                className="flex items-center justify-between gap-2 py-2 px-1 border-b border-border/40 hover:bg-muted/20 transition-colors"
              >
                <a
                  href={`/scan?url=${encodeURIComponent(d)}`}
                  className="hover:text-primary hover:underline inline-flex items-center gap-1.5 min-w-0 font-medium truncate"
                  title={`Scan ${d}`}
                >
                  <DomainIcon domain={d} file={ic} />
                  <span className="truncate">{d}</span>
                </a>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums font-medium text-foreground">{s}/100</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {top.length > 0 && !results && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-0.5 pt-1">
            {visible.map((e) => (
              <div
                key={e.domain}
                className="flex items-center justify-between gap-2 py-2 px-1 border-b border-border/40 hover:bg-muted/20 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[11px] tabular-nums text-muted-foreground w-12 shrink-0 text-right font-medium whitespace-nowrap break-normal">
                    #{e.rank}
                  </span>
                  <a
                    href={`/scan?url=${encodeURIComponent(e.domain)}`}
                    className="hover:text-primary hover:underline inline-flex items-center gap-1.5 min-w-0 font-medium truncate"
                    title={`Scan ${e.domain}`}
                  >
                    <DomainIcon domain={e.domain} file={e.icon ?? null} />
                    <span className="truncate">{e.domain}</span>
                  </a>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums font-medium text-foreground">{e.score}/100</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
      {visibleTotal > 100 && !results && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="text-primary hover:underline text-xs font-medium"
        >
          {expanded ? 'Show top 100' : 'Show all 500'}
        </button>
      )}
    </div>
  );
}
