'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
  LabelList,
} from 'recharts';
import {
  Search,
  ExternalLink,
  Download,
  LayoutGrid,
  Table2,
  ChevronDown,
  ChevronUp,
  X,
  Scale,
  AlertTriangle,
  Sparkles,
  TrendingUp,
  BarChart3,
  MessageSquareQuote,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface InstitutionOutlook {
  name: string;
  slug: string;
  category: string;
  region: string;
  reportTitle: string;
  shortUrl: string;
  url: string;
  sourceType: string;
  headlineThesis: string;
  stance: {
    macro: string;
    equities: string;
    bonds: string;
    ai: string;
    gold: string;
    em: string;
  };
  forecasts: {
    globalGdp: string | null;
    usGdp: string | null;
    euroGdp: string | null;
    usInflation: string | null;
    fedRate: string | null;
    us10y: string | null;
    sp500: number | string | null;
    gold: string | null;
    oil: string | null;
    aiCapex: string | null;
  };
  keyCalls: string[];
  topRisks: string[];
  themes: string[];
  notableQuote: string | null;
}

export interface XPrediction {
  author: string;
  handle: string;
  role: string;
  theme: string;
  likes: number | null;
  date: string;
  origin: string;
  text: string;
}

export interface Outlooks2027Dataset {
  updatedAt: string;
  institutionCount: number;
  institutions: InstitutionOutlook[];
  xPredictions: {
    sourceUrl: string;
    sourceTitle: string;
    totalPredictionsIndexed: number;
    totalPeopleIndexed: number;
    note: string;
    themeBreakdown: { theme: string; predictions: number; people: number }[];
    consensus: { title: string; summary: string; voices: string[] }[];
    splits: { topic: string; bullSide: string; cautiousSide: string }[];
    predictions: XPrediction[];
  };
  faultLines: {
    title: string;
    wallStreet: string;
    siliconValley: string;
    signal: string;
  }[];
}

type TabId = 'overview' | 'institutions' | 'forecasts' | 'x';

const STANCE_RANK: Record<string, number> = {
  Bullish: 4,
  Overweight: 4,
  Constructive: 3,
  Selective: 2,
  Neutral: 2,
  Cautious: 1,
  Skeptical: 0,
  Underweight: 0,
  Bearish: 0,
};

function stanceBadgeClass(val: string): string {
  switch (val) {
    case 'Bullish':
    case 'Overweight':
      return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
    case 'Constructive':
      return 'bg-teal-500/10 text-teal-700 dark:text-teal-300 border-teal-500/25';
    case 'Selective':
      return 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25';
    case 'Neutral':
      return 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-300 border-zinc-500/25';
    case 'Cautious':
      return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25';
    case 'Underweight':
    case 'Skeptical':
    case 'Bearish':
      return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25';
    default:
      return 'bg-muted/50 text-muted-foreground border-border/50';
  }
}

function parseSp500Num(val: number | string | null): number | null {
  if (typeof val === 'number') return val;
  if (!val) return null;
  const nums = String(val)
    .replace(/,/g, '')
    .match(/\d{4}/g);
  if (!nums || nums.length === 0) return null;
  if (nums.length >= 2) return Math.round((Number(nums[0]) + Number(nums[1])) / 2);
  return Number(nums[0]);
}

function countForecasts(inst: InstitutionOutlook): number {
  return Object.values(inst.forecasts).filter((v) => v !== null && v !== '').length;
}

const SP500_TARGETS = [
  { firm: 'Bank of America', target: 7800, label: '7,800' },
  { firm: 'Deutsche Bank', target: 8200, label: '8,200' },
  { firm: 'UBS', target: 8200, label: '8,200' },
  { firm: 'Wells Fargo', target: 8300, label: '8,200–8,400' },
  { firm: 'Pictet AM', target: 8350, label: '8,350' },
  { firm: 'Standard Chartered', target: 8400, label: '8,400' },
  { firm: 'Morgan Stanley', target: 8700, label: '8,700' },
];

const GOLD_TARGETS = [
  { firm: 'State Street', target: 4000, label: '~$4,000' },
  { firm: 'Standard Chartered', target: 4300, label: '$4,300' },
  { firm: 'Wells Fargo', target: 4400, label: '$4,300–$4,500' },
  { firm: 'Deutsche Bank', target: 4500, label: '$4,500' },
  { firm: 'Pictet AM', target: 4500, label: '~$4,500' },
  { firm: 'UBS', target: 5000, label: '$5,000' },
];

const AI_CAPEX_ESTIMATES = [
  { firm: 'J.P. Morgan AM', capex: 1.1, label: '$1.1T' },
  { firm: 'State Street', capex: 1.1, label: '>$1.1T' },
  { firm: 'Standard Chartered', capex: 1.2, label: '$1.2T' },
  { firm: 'Merrill Lynch', capex: 1.4, label: '>$1.4T' },
  { firm: 'UBS', capex: 1.4, label: '$1.4T' },
  { firm: 'Barclays PB', capex: 1.5, label: '>$1.5T' },
  { firm: 'Morgan Stanley', capex: 1.7, label: '$1.7T' },
  { firm: 'Pictet AM', capex: 1.7, label: '$1.7T' },
];

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function Outlooks2027Hub({ data }: { data: Outlooks2027Dataset }) {
  const [activeTab, setActiveTab] = useState<TabId>('overview');

  // Institution filters
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [macroFilter, setMacroFilter] = useState('All');
  const [equityFilter, setEquityFilter] = useState('All');
  const [bondFilter, setBondFilter] = useState('All');
  const [aiFilter, setAiFilter] = useState('All');
  const [themeFilter, setThemeFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'bullish' | 'cautious' | 'sp500' | 'forecasts'>('name');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [expandedSlugs, setExpandedSlugs] = useState<Set<string>>(new Set());
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Forecast matrix filter
  const [matrixFilter, setMatrixFilter] = useState<'any' | 'sp500' | 'gold' | 'aiCapex' | 'rates' | 'gdp'>('any');

  // X predictions filter
  const [xQuery, setXQuery] = useState('');
  const [xTheme, setXTheme] = useState('All');

  const regions = useMemo(
    () => ['All', ...Array.from(new Set(data.institutions.map((i) => i.region))).sort()],
    [data.institutions]
  );
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.institutions.map((i) => i.category))).sort()],
    [data.institutions]
  );
  const allThemes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const inst of data.institutions) {
      for (const t of inst.themes) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([theme, count]) => ({ theme, count }));
  }, [data.institutions]);

  const stanceConsensus = useMemo(() => {
    const dims: { key: keyof InstitutionOutlook['stance']; label: string }[] = [
      { key: 'macro', label: 'Macro' },
      { key: 'equities', label: 'Equities' },
      { key: 'bonds', label: 'Bonds' },
      { key: 'ai', label: 'AI View' },
      { key: 'em', label: 'EM / Asia' },
      { key: 'gold', label: 'Gold' },
    ];
    return dims.map(({ key, label }) => {
      let positive = 0;
      let balanced = 0;
      let cautious = 0;
      let notStated = 0;
      for (const inst of data.institutions) {
        const v = inst.stance[key];
        if (v === 'Bullish' || v === 'Overweight' || v === 'Constructive') positive++;
        else if (v === 'Selective' || v === 'Neutral') balanced++;
        else if (v === 'Cautious' || v === 'Underweight' || v === 'Skeptical' || v === 'Bearish') cautious++;
        else notStated++;
      }
      return { key, label, Positive: positive, Balanced: balanced, Cautious: cautious, 'Not Stated': notStated };
    });
  }, [data.institutions]);

  const macroConstructiveCount = useMemo(
    () => data.institutions.filter((i) => i.stance.macro === 'Constructive' || i.stance.macro === 'Bullish').length,
    [data.institutions]
  );

  const filteredInstitutions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.institutions.filter((inst) => {
      if (regionFilter !== 'All' && inst.region !== regionFilter) return false;
      if (categoryFilter !== 'All' && inst.category !== categoryFilter) return false;
      if (macroFilter !== 'All' && inst.stance.macro !== macroFilter) return false;
      if (equityFilter !== 'All' && inst.stance.equities !== equityFilter) return false;
      if (bondFilter !== 'All' && inst.stance.bonds !== bondFilter) return false;
      if (aiFilter !== 'All' && inst.stance.ai !== aiFilter) return false;
      if (themeFilter !== 'All' && !inst.themes.includes(themeFilter)) return false;
      if (q) {
        const hay = [
          inst.name,
          inst.reportTitle,
          inst.headlineThesis,
          inst.region,
          inst.category,
          ...inst.keyCalls,
          ...inst.topRisks,
          ...inst.themes,
          inst.notableQuote ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'bullish') {
        const diff = (STANCE_RANK[b.stance.macro] ?? 0) - (STANCE_RANK[a.stance.macro] ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'cautious') {
        const diff = (STANCE_RANK[a.stance.macro] ?? 0) - (STANCE_RANK[b.stance.macro] ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'sp500') {
        const av = parseSp500Num(a.forecasts.sp500) ?? -1;
        const bv = parseSp500Num(b.forecasts.sp500) ?? -1;
        if (av !== bv) return bv - av;
      } else if (sortBy === 'forecasts') {
        const diff = countForecasts(b) - countForecasts(a);
        if (diff !== 0) return diff;
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [
    data.institutions,
    query,
    regionFilter,
    categoryFilter,
    macroFilter,
    equityFilter,
    bondFilter,
    aiFilter,
    themeFilter,
    sortBy,
  ]);

  const forecastRows = useMemo(() => {
    return data.institutions
      .filter((inst) => {
        const f = inst.forecasts;
        if (matrixFilter === 'sp500') return Boolean(f.sp500);
        if (matrixFilter === 'gold') return Boolean(f.gold);
        if (matrixFilter === 'aiCapex') return Boolean(f.aiCapex);
        if (matrixFilter === 'rates') return Boolean(f.fedRate || f.us10y || f.usInflation);
        if (matrixFilter === 'gdp') return Boolean(f.globalGdp || f.usGdp || f.euroGdp);
        return countForecasts(inst) > 0;
      })
      .sort((a, b) => countForecasts(b) - countForecasts(a) || a.name.localeCompare(b.name));
  }, [data.institutions, matrixFilter]);

  const filteredX = useMemo(() => {
    const q = xQuery.trim().toLowerCase();
    return data.xPredictions.predictions.filter((p) => {
      if (xTheme !== 'All' && p.theme !== xTheme) return false;
      if (q) {
        const hay = `${p.author} ${p.handle} ${p.role} ${p.theme} ${p.text} ${p.origin}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data.xPredictions.predictions, xQuery, xTheme]);

  const comparedInstitutions = useMemo(
    () => compareSlugs.map((s) => data.institutions.find((i) => i.slug === s)).filter(Boolean) as InstitutionOutlook[],
    [compareSlugs, data.institutions]
  );

  function toggleExpand(slug: string) {
    setExpandedSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function toggleCompare(slug: string) {
    setCompareSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= 4) return [...prev.slice(1), slug];
      return [...prev, slug];
    });
  }

  function resetFilters() {
    setQuery('');
    setRegionFilter('All');
    setCategoryFilter('All');
    setMacroFilter('All');
    setEquityFilter('All');
    setBondFilter('All');
    setAiFilter('All');
    setThemeFilter('All');
    setSortBy('name');
  }

  function jumpToTheme(theme: string) {
    resetFilters();
    setThemeFilter(theme);
    setActiveTab('institutions');
  }

  function exportCsv() {
    const headers = [
      'Institution',
      'Category',
      'Region',
      'Report Title',
      'Macro',
      'Equities',
      'Bonds',
      'AI',
      'Gold',
      'EM',
      'Global GDP',
      'US GDP',
      'Euro GDP',
      'US Inflation',
      'Fed Rate',
      'US 10Y',
      'S&P 500',
      'Gold Target',
      'Oil',
      'AI Capex',
      'Themes',
      'Thesis',
      'URL',
    ];
    const rows = filteredInstitutions.map((i) =>
      [
        i.name,
        i.category,
        i.region,
        i.reportTitle,
        i.stance.macro,
        i.stance.equities,
        i.stance.bonds,
        i.stance.ai,
        i.stance.gold,
        i.stance.em,
        i.forecasts.globalGdp,
        i.forecasts.usGdp,
        i.forecasts.euroGdp,
        i.forecasts.usInflation,
        i.forecasts.fedRate,
        i.forecasts.us10y,
        i.forecasts.sp500,
        i.forecasts.gold,
        i.forecasts.oil,
        i.forecasts.aiCapex,
        i.themes.join('; '),
        i.headlineThesis,
        i.url,
      ]
        .map(csvEscape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `2027-institutional-outlooks-${filteredInstitutions.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasActiveFilters =
    query ||
    regionFilter !== 'All' ||
    categoryFilter !== 'All' ||
    macroFilter !== 'All' ||
    equityFilter !== 'All' ||
    bondFilter !== 'All' ||
    aiFilter !== 'All' ||
    themeFilter !== 'All';

  return (
    <div className="space-y-8">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Institutions', value: String(data.institutionCount), sub: 'Global banks, AMs & wealth' },
          { label: 'Macro Constructive', value: `${macroConstructiveCount}/${data.institutionCount}`, sub: `${data.institutionCount - macroConstructiveCount} cautious` },
          { label: 'S&P 500 Range', value: '7,800–8,700', sub: '7 named year-end targets' },
          { label: 'Gold Range', value: '$4k–$5k', sub: '6 named 2027 targets' },
          { label: '2027 AI Capex', value: '$1.1T–$1.7T', sub: '8 named estimates' },
          { label: 'X Predictions', value: `${data.xPredictions.totalPredictionsIndexed}`, sub: `${data.xPredictions.totalPeopleIndexed} VCs & founders` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-lg border border-border/70 bg-muted/20 p-3.5 text-left"
          >
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {kpi.label}
            </p>
            <p className="mt-1 text-lg sm:text-xl font-semibold tracking-tight tabular-nums text-foreground">
              {kpi.value}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Primary tab bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div role="tablist" aria-label="2027 Outlook sections" className="flex flex-wrap gap-1.5">
          {[
            { id: 'overview' as const, label: 'Overview & Charts', icon: BarChart3 },
            { id: 'institutions' as const, label: `48 Institutions`, icon: TrendingUp },
            { id: 'forecasts' as const, label: `Forecast Matrix (${forecastRows.length})`, icon: Table2 },
            { id: 'x' as const, label: 'X Predictions (VCs & Founders)', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors',
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border/70 bg-background text-foreground hover:bg-muted/60'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-muted-foreground">Updated {data.updatedAt} · Static zero-API index</p>
      </div>

      {/* ────────────────────────── TAB 1: OVERVIEW ────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Stance Consensus */}
          <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Institutional Stance Consensus (48 Firms)</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Distribution of explicit 2027 views across macro, asset classes, and themes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Positive / OW / Constructive
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> Selective / Neutral
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Cautious / UW / Skeptical
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-zinc-300 dark:bg-zinc-700" /> Not Stated
                </span>
              </div>
            </div>

            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stanceConsensus} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.2} />
                  <XAxis type="number" domain={[0, 48]} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="label" width={78} tick={{ fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'hsl(var(--background))',
                      borderColor: 'hsl(var(--border))',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="Positive" stackId="a" fill="#059669" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Balanced" stackId="a" fill="#0ea5e9" />
                  <Bar dataKey="Cautious" stackId="a" fill="#f59e0b" />
                  <Bar dataKey="Not Stated" stackId="a" fill="#71717a" fillOpacity={0.35} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* 3 Quantitative Forecast Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold">S&amp;P 500 Year-End 2027 Targets</h2>
                <p className="text-xs text-muted-foreground">Base-case targets (midpoint where ranged)</p>
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SP500_TARGETS} layout="vertical" margin={{ top: 4, right: 48, left: 4, bottom: 4 }}>
                    <XAxis type="number" domain={[7200, 9000]} hide />
                    <YAxis type="category" dataKey="firm" width={118} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: number) => [`${v.toLocaleString()}`, 'Target']}
                      contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', fontSize: '12px' }}
                    />
                    <Bar dataKey="target" radius={[0, 4, 4, 0]}>
                      {SP500_TARGETS.map((entry, idx) => (
                        <Cell key={entry.firm} fill={idx === SP500_TARGETS.length - 1 ? '#059669' : '#3f3f46'} />
                      ))}
                      <LabelList dataKey="label" position="right" style={{ fontSize: 10, fill: 'currentColor' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold">Gold 2027 Targets ($/oz)</h2>
                <p className="text-xs text-muted-foreground">Structural hedge against debt &amp; geopolitics</p>
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={GOLD_TARGETS} layout="vertical" margin={{ top: 4, right: 56, left: 4, bottom: 4 }}>
                    <XAxis type="number" domain={[3500, 5400]} hide />
                    <YAxis type="category" dataKey="firm" width={118} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: number) => [`$${v.toLocaleString()}/oz`, 'Target']}
                      contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', fontSize: '12px' }}
                    />
                    <Bar dataKey="target" fill="#d97706" radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="label" position="right" style={{ fontSize: 10, fill: 'currentColor' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold">2027 AI Capex Estimates ($T)</h2>
                <p className="text-xs text-muted-foreground">Hyperscaler &amp; data-center spend forecasts</p>
              </div>
              <div className="h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={AI_CAPEX_ESTIMATES} layout="vertical" margin={{ top: 4, right: 44, left: 4, bottom: 4 }}>
                    <XAxis type="number" domain={[0, 2.0]} hide />
                    <YAxis type="category" dataKey="firm" width={118} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(v: number) => [`$${v.toFixed(1)}T`, 'AI Capex']}
                      contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', fontSize: '12px' }}
                    />
                    <Bar dataKey="capex" fill="#0284c7" radius={[0, 4, 4, 0]}>
                      <LabelList dataKey="label" position="right" style={{ fontSize: 10, fill: 'currentColor' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Fault Lines: Wall Street vs. Silicon Valley */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">
                The 4 Great Fault Lines: Wall Street vs. Silicon Valley
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Comparing 48 global financial institutions against 75 VCs and founders on X reveals radically different mental models for 2027.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.faultLines.map((fl) => (
                <div key={fl.title} className="rounded-xl border border-border/70 bg-muted/15 p-4 sm:p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-foreground">{fl.title}</h3>
                  <div className="space-y-2 text-xs leading-relaxed">
                    <div className="rounded-lg border border-border/50 bg-background p-3">
                      <span className="font-semibold uppercase tracking-wider text-[10px] text-sky-600 dark:text-sky-400">
                        Wall Street (48 Institutions)
                      </span>
                      <p className="mt-1 text-muted-foreground">{fl.wallStreet}</p>
                    </div>
                    <div className="rounded-lg border border-border/50 bg-background p-3">
                      <span className="font-semibold uppercase tracking-wider text-[10px] text-emerald-600 dark:text-emerald-400">
                        Silicon Valley / X (75 VCs &amp; Founders)
                      </span>
                      <p className="mt-1 text-muted-foreground">{fl.siliconValley}</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-foreground/80">
                    <span className="font-medium">Signal to watch:</span> {fl.signal}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Top Institutional Themes (clickable filters) */}
          <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold tracking-tight">Top Themes Across 48 Institutions</h2>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Click any theme to filter the 48-institution explorer immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('institutions')}
                className="text-xs font-medium text-primary hover:underline"
              >
                Browse all 48 →
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {allThemes.map(({ theme, count }) => (
                <button
                  key={theme}
                  type="button"
                  onClick={() => jumpToTheme(theme)}
                  className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-muted/30 px-3 py-1.5 text-xs font-medium transition-colors hover:border-foreground hover:bg-muted"
                >
                  <span>{theme}</span>
                  <span className="rounded-full bg-background px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ────────────────────────── TAB 2: 48 INSTITUTIONS ────────────────────────── */}
      {activeTab === 'institutions' && (
        <div className="space-y-4">
          {/* Controls */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search institutions, theses, tickers, risks, quotes (e.g. Hormuz, France, 8,200, neocloud)..."
                  className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-foreground"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
                >
                  {viewMode === 'cards' ? <Table2 className="h-3.5 w-3.5" /> : <LayoutGrid className="h-3.5 w-3.5" />}
                  {viewMode === 'cards' ? 'Table' : 'Cards'}
                </button>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-3 py-2 text-xs font-medium hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                {regions.map((r) => <option key={r} value={r}>{r === 'All' ? 'All Regions' : r}</option>)}
              </select>
              <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Types' : c}</option>)}
              </select>
              <select aria-label="Macro stance" value={macroFilter} onChange={(e) => setMacroFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                <option value="All">Macro: All</option>
                <option value="Bullish">Bullish</option>
                <option value="Constructive">Constructive</option>
                <option value="Cautious">Cautious</option>
              </select>
              <select aria-label="Equities stance" value={equityFilter} onChange={(e) => setEquityFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                <option value="All">Equities: All</option>
                <option value="Overweight">Overweight</option>
                <option value="Selective">Selective</option>
                <option value="Neutral">Neutral</option>
                <option value="Underweight">Underweight</option>
              </select>
              <select aria-label="Bonds stance" value={bondFilter} onChange={(e) => setBondFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                <option value="All">Bonds: All</option>
                <option value="Overweight">Overweight</option>
                <option value="Selective">Selective</option>
                <option value="Neutral">Neutral</option>
                <option value="Cautious">Cautious</option>
                <option value="Underweight">Underweight</option>
              </select>
              <select aria-label="AI stance" value={aiFilter} onChange={(e) => setAiFilter(e.target.value)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                <option value="All">AI: All</option>
                <option value="Bullish">Bullish</option>
                <option value="Selective">Selective</option>
                <option value="Cautious">Cautious</option>
                <option value="Skeptical">Skeptical</option>
              </select>
              <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                <option value="name">Sort: A–Z</option>
                <option value="bullish">Most Bullish Macro</option>
                <option value="cautious">Most Cautious Macro</option>
                <option value="sp500">Highest S&amp;P Target</option>
                <option value="forecasts">Most Targets</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <div className="flex flex-wrap items-center gap-2">
                <span>
                  Showing <strong className="text-foreground">{filteredInstitutions.length}</strong> of {data.institutionCount} institutions
                </span>
                {themeFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setThemeFilter('All')}
                    className="inline-flex items-center gap-1 rounded-full bg-foreground px-2.5 py-0.5 text-[11px] text-background"
                  >
                    Theme: {themeFilter} <X className="h-3 w-3" />
                  </button>
                )}
                {hasActiveFilters && (
                  <button type="button" onClick={resetFilters} className="text-primary hover:underline">
                    Reset filters
                  </button>
                )}
              </div>

              {compareSlugs.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCompareModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1 text-xs font-medium text-background"
                >
                  <Scale className="h-3.5 w-3.5" />
                  Compare selected ({compareSlugs.length}/4)
                </button>
              )}
            </div>
          </div>

          {/* Cards View */}
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredInstitutions.map((inst) => {
                const expanded = expandedSlugs.has(inst.slug);
                const selected = compareSlugs.includes(inst.slug);
                const isMismatch = inst.sourceType === 'Source Mismatch';
                const chips: [string, string][] = [];
                if (inst.forecasts.globalGdp) chips.push(['Global GDP', inst.forecasts.globalGdp]);
                if (inst.forecasts.usGdp) chips.push(['US GDP', inst.forecasts.usGdp]);
                if (inst.forecasts.usInflation) chips.push(['US CPI', inst.forecasts.usInflation]);
                if (inst.forecasts.fedRate) chips.push(['Fed', inst.forecasts.fedRate]);
                if (inst.forecasts.us10y) chips.push(['10Y UST', inst.forecasts.us10y]);
                if (inst.forecasts.sp500) chips.push(['S&P 500', String(inst.forecasts.sp500)]);
                if (inst.forecasts.gold) chips.push(['Gold', inst.forecasts.gold]);
                if (inst.forecasts.oil) chips.push(['Oil', inst.forecasts.oil]);
                if (inst.forecasts.aiCapex) chips.push(['AI Capex', inst.forecasts.aiCapex]);

                return (
                  <article
                    key={inst.slug}
                    className={cn(
                      'rounded-xl border bg-background p-4 sm:p-5 space-y-3 transition-colors',
                      selected ? 'border-foreground ring-1 ring-foreground/20' : 'border-border/70'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-semibold text-foreground">{inst.name}</h3>
                          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground border border-border/60 rounded px-1.5 py-0.5">
                            {inst.region}
                          </span>
                          <span className="text-[10px] text-muted-foreground">{inst.category}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{inst.reportTitle}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleCompare(inst.slug)}
                        aria-label={`Compare ${inst.name}`}
                        className={cn(
                          'shrink-0 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                          selected
                            ? 'border-foreground bg-foreground text-background'
                            : 'border-border/70 text-muted-foreground hover:text-foreground hover:bg-muted'
                        )}
                      >
                        {selected ? 'Selected' : 'Compare'}
                      </button>
                    </div>

                    {isMismatch && (
                      <div className="flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-800 dark:text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>Source URL resolves to an archived Sept 2024 PDF — flagged honestly without fabricated 2027 figures.</span>
                      </div>
                    )}

                    {/* Stance pills */}
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {[
                        ['Macro', inst.stance.macro],
                        ['EQ', inst.stance.equities],
                        ['Bonds', inst.stance.bonds],
                        ['AI', inst.stance.ai],
                        inst.stance.em !== 'Not Stated' ? ['EM', inst.stance.em] : null,
                        inst.stance.gold !== 'Not Stated' ? ['Gold', inst.stance.gold] : null,
                      ]
                        .filter(Boolean)
                        .map((pair) => {
                          const [k, v] = pair as [string, string];
                          return (
                            <span
                              key={k}
                              className={cn('rounded-full border px-2 py-0.5 font-medium', stanceBadgeClass(v))}
                            >
                              {k}: {v}
                            </span>
                          );
                        })}
                    </div>

                    <p className="text-xs sm:text-sm leading-relaxed text-foreground/90">
                      {inst.headlineThesis}
                    </p>

                    {chips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {chips.map(([k, v]) => (
                          <span
                            key={k}
                            className="rounded-md bg-muted/60 px-2 py-1 text-[11px] tabular-nums text-foreground"
                          >
                            <span className="text-muted-foreground">{k}:</span> <strong>{v}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    {expanded && (
                      <div className="space-y-3 border-t border-border/50 pt-3 text-xs">
                        <div>
                          <p className="font-semibold text-foreground mb-1">Key Calls</p>
                          <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                            {inst.keyCalls.map((c, idx) => <li key={idx}>{c}</li>)}
                          </ul>
                        </div>
                        <div>
                          <p className="font-semibold text-foreground mb-1">Top Risks</p>
                          <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                            {inst.topRisks.map((r, idx) => <li key={idx}>{r}</li>)}
                          </ul>
                        </div>
                        {inst.notableQuote && (
                          <blockquote className="flex gap-2 rounded-md border-l-2 border-foreground/40 bg-muted/30 px-3 py-2 italic text-foreground/85">
                            <MessageSquareQuote className="h-3.5 w-3.5 shrink-0 mt-0.5 text-muted-foreground" />
                            <span>&ldquo;{inst.notableQuote}&rdquo;</span>
                          </blockquote>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleExpand(inst.slug)}
                          className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
                        >
                          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                          {expanded ? 'Hide details' : `Key calls & risks (${inst.keyCalls.length})`}
                        </button>
                      </div>
                      <div className="flex items-center gap-3 text-muted-foreground">
                        <span className="text-[10px]">{inst.sourceType}</span>
                        <a
                          href={inst.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          Report <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Table View */
            <div className="overflow-x-auto rounded-xl border border-border/70">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="sticky left-0 bg-muted/40 px-3 py-2.5 font-semibold">Institution</th>
                    <th className="px-2.5 py-2.5 font-semibold">Region</th>
                    <th className="px-2.5 py-2.5 font-semibold">Macro</th>
                    <th className="px-2.5 py-2.5 font-semibold">Equities</th>
                    <th className="px-2.5 py-2.5 font-semibold">Bonds</th>
                    <th className="px-2.5 py-2.5 font-semibold">AI</th>
                    <th className="px-2.5 py-2.5 font-semibold">US GDP</th>
                    <th className="px-2.5 py-2.5 font-semibold">S&amp;P 500</th>
                    <th className="px-2.5 py-2.5 font-semibold">Gold</th>
                    <th className="px-2.5 py-2.5 font-semibold">Report</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredInstitutions.map((inst) => (
                    <tr key={inst.slug} className="hover:bg-muted/20">
                      <td className="sticky left-0 bg-background px-3 py-2.5 font-medium whitespace-nowrap">
                        {inst.name}
                      </td>
                      <td className="px-2.5 py-2.5 text-muted-foreground whitespace-nowrap">{inst.region}</td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-medium', stanceBadgeClass(inst.stance.macro))}>
                          {inst.stance.macro}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-medium', stanceBadgeClass(inst.stance.equities))}>
                          {inst.stance.equities}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-medium', stanceBadgeClass(inst.stance.bonds))}>
                          {inst.stance.bonds}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <span className={cn('rounded-full border px-2 py-0.5 text-[10px] font-medium', stanceBadgeClass(inst.stance.ai))}>
                          {inst.stance.ai}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.usGdp ?? '—'}</td>
                      <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.sp500 ?? '—'}</td>
                      <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.gold ?? '—'}</td>
                      <td className="px-2.5 py-2.5 whitespace-nowrap">
                        <a href={inst.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-0.5">
                          Open <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ────────────────────────── TAB 3: FORECAST MATRIX ────────────────────────── */}
      {activeTab === 'forecasts' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Quantitative 2027 Forecast Matrix</h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Every explicit numeric 2027 target extracted verbatim from the 48 institutional reports (blank = not stated).
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'any' as const, label: 'All w/ numbers' },
                { id: 'sp500' as const, label: 'S&P 500' },
                { id: 'gold' as const, label: 'Gold' },
                { id: 'aiCapex' as const, label: 'AI Capex' },
                { id: 'rates' as const, label: 'Fed / 10Y / CPI' },
                { id: 'gdp' as const, label: 'GDP' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMatrixFilter(f.id)}
                  className={cn(
                    'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    matrixFilter === f.id
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border/70 hover:bg-muted'
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border/70">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 text-muted-foreground uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="sticky left-0 bg-muted/40 px-3 py-2.5 font-semibold">Institution</th>
                  <th className="px-2.5 py-2.5 font-semibold">Global GDP</th>
                  <th className="px-2.5 py-2.5 font-semibold">US GDP</th>
                  <th className="px-2.5 py-2.5 font-semibold">Euro GDP</th>
                  <th className="px-2.5 py-2.5 font-semibold">US Inflation</th>
                  <th className="px-2.5 py-2.5 font-semibold">Fed Rate</th>
                  <th className="px-2.5 py-2.5 font-semibold">10Y UST</th>
                  <th className="px-2.5 py-2.5 font-semibold">S&amp;P 500</th>
                  <th className="px-2.5 py-2.5 font-semibold">Gold</th>
                  <th className="px-2.5 py-2.5 font-semibold">Oil</th>
                  <th className="px-2.5 py-2.5 font-semibold">AI Capex</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {forecastRows.map((inst) => (
                  <tr key={inst.slug} className="hover:bg-muted/20">
                    <td className="sticky left-0 bg-background px-3 py-2.5 font-medium whitespace-nowrap">
                      <a href={inst.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {inst.name}
                      </a>
                    </td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.globalGdp ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.usGdp ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.euroGdp ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.usInflation ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.fedRate ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.us10y ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums font-semibold whitespace-nowrap">{inst.forecasts.sp500 ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums font-semibold whitespace-nowrap">{inst.forecasts.gold ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.oil ?? '—'}</td>
                    <td className="px-2.5 py-2.5 tabular-nums whitespace-nowrap">{inst.forecasts.aiCapex ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ────────────────────────── TAB 4: X PREDICTIONS ────────────────────────── */}
      {activeTab === 'x' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-border/70 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground">
            <strong className="text-foreground">Source &amp; scope:</strong> Indexed from{' '}
            <a
              href={data.xPredictions.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              {data.xPredictions.sourceTitle}
            </a>{' '}
            ({data.xPredictions.totalPredictionsIndexed} predictions from {data.xPredictions.totalPeopleIndexed} people).{' '}
            {data.xPredictions.note}
          </div>

          {/* 9-Theme Bar Chart */}
          <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-6 space-y-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">All 163 X Predictions by Theme</h2>
              <p className="text-xs text-muted-foreground">Complete 9-theme distribution across 75 VCs, founders, and researchers.</p>
            </div>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.xPredictions.themeBreakdown} layout="vertical" margin={{ top: 4, right: 44, left: 10, bottom: 4 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="theme" width={205} tick={{ fontSize: 11 }} />
                  <Tooltip
                    formatter={(v: number, _n, props) => [`${v} predictions (${props.payload.people} people)`, 'Count']}
                    contentStyle={{ backgroundColor: 'hsl(var(--background))', borderColor: 'hsl(var(--border))', fontSize: '12px' }}
                  />
                  <Bar dataKey="predictions" fill="#0f172a" radius={[0, 4, 4, 0]}>
                    <LabelList dataKey="predictions" position="right" style={{ fontSize: 11, fill: 'currentColor' }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Where they agree & split */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-5 space-y-3">
              <h2 className="text-base font-semibold">Where VCs &amp; Founders Agree (5 Pillars)</h2>
              <div className="space-y-3">
                {data.xPredictions.consensus.map((item) => (
                  <div key={item.title} className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1">
                    <p className="text-xs font-semibold text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.summary}</p>
                    <p className="text-[10px] text-muted-foreground/80">Voices: {item.voices.join(', ')}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-border/70 bg-background p-4 sm:p-5 space-y-3">
              <h2 className="text-base font-semibold">Where VCs &amp; Founders Split (4 Debates)</h2>
              <div className="space-y-3">
                {data.xPredictions.splits.map((s) => (
                  <div key={s.topic} className="rounded-lg border border-border/50 bg-muted/20 p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-foreground">{s.topic}</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">Optimistic:</span> {s.bullSide}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      <span className="font-medium text-amber-700 dark:text-amber-400">Skeptical / Shift:</span> {s.cautiousSide}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Searchable verified predictions */}
          <section className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-semibold">Verified Founder &amp; VC 2027 Predictions ({filteredX.length})</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="search"
                  value={xQuery}
                  onChange={(e) => setXQuery(e.target.value)}
                  placeholder="Filter author, handle, or keyword..."
                  className="rounded-md border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-foreground"
                />
                <select
                  aria-label="X theme filter"
                  value={xTheme}
                  onChange={(e) => setXTheme(e.target.value)}
                  className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs"
                >
                  <option value="All">All themes</option>
                  {data.xPredictions.themeBreakdown.map((t) => (
                    <option key={t.theme} value={t.theme}>{t.theme}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredX.map((p, idx) => (
                <article key={`${p.handle}-${idx}`} className="rounded-xl border border-border/70 bg-background p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {p.author} <span className="font-normal text-muted-foreground text-xs">{p.handle}</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">{p.role}</p>
                    </div>
                    <span className="shrink-0 rounded-full border border-border/60 bg-muted/40 px-2 py-0.5 text-[10px] text-muted-foreground">
                      {p.date}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-foreground/90">{p.text}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-muted-foreground">
                    <span className="rounded bg-muted/50 px-1.5 py-0.5">{p.theme}</span>
                    <span>
                      {p.likes !== null ? `${p.likes.toLocaleString()} likes · ` : ''}
                      {p.origin}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {showCompareModal && comparedInstitutions.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Compare selected institutions"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowCompareModal(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-5xl overflow-auto rounded-xl border border-border bg-background p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Side-by-Side Comparison ({comparedInstitutions.length})</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => { setCompareSlugs([]); setShowCompareModal(false); }}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear all
                </button>
                <button
                  type="button"
                  onClick={() => setShowCompareModal(false)}
                  aria-label="Close comparison"
                  className="rounded-md border border-border p-1 hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="py-2 pr-3 text-muted-foreground font-semibold w-28">Metric</th>
                    {comparedInstitutions.map((inst) => (
                      <th key={inst.slug} className="py-2 px-3 font-semibold text-sm min-w-[180px]">
                        {inst.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {[
                    ['Report', (i: InstitutionOutlook) => i.reportTitle],
                    ['Macro', (i: InstitutionOutlook) => i.stance.macro],
                    ['Equities', (i: InstitutionOutlook) => i.stance.equities],
                    ['Bonds', (i: InstitutionOutlook) => i.stance.bonds],
                    ['AI View', (i: InstitutionOutlook) => i.stance.ai],
                    ['Gold View', (i: InstitutionOutlook) => i.stance.gold],
                    ['EM / Asia', (i: InstitutionOutlook) => i.stance.em],
                    ['Global GDP', (i: InstitutionOutlook) => i.forecasts.globalGdp ?? '—'],
                    ['US GDP', (i: InstitutionOutlook) => i.forecasts.usGdp ?? '—'],
                    ['US Inflation', (i: InstitutionOutlook) => i.forecasts.usInflation ?? '—'],
                    ['Fed Rate', (i: InstitutionOutlook) => i.forecasts.fedRate ?? '—'],
                    ['10Y UST', (i: InstitutionOutlook) => i.forecasts.us10y ?? '—'],
                    ['S&P 500', (i: InstitutionOutlook) => String(i.forecasts.sp500 ?? '—')],
                    ['Gold Target', (i: InstitutionOutlook) => i.forecasts.gold ?? '—'],
                    ['Oil', (i: InstitutionOutlook) => i.forecasts.oil ?? '—'],
                    ['AI Capex', (i: InstitutionOutlook) => i.forecasts.aiCapex ?? '—'],
                    ['Core Thesis', (i: InstitutionOutlook) => i.headlineThesis],
                  ].map(([label, getter]) => (
                    <tr key={label as string}>
                      <td className="py-2 pr-3 font-medium text-muted-foreground align-top">{label as string}</td>
                      {comparedInstitutions.map((inst) => (
                        <td key={inst.slug} className="py-2 px-3 align-top text-foreground/90">
                          {(getter as (i: InstitutionOutlook) => string)(inst)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
