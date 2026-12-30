'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ScatterChart,
  Scatter,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts';
import { Search, MoveUpRight, Download } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TraitAbbr = 'E' | 'A' | 'C' | 'ES' | 'I';

export interface TraitResult {
  name: string;
  abbr: TraitAbbr;
  mean: number | null;
  sd: number | null;
  n: number;
  eligible: boolean;
  ceilingScores: number;
  nullOnlyLower: number | null;
  nullOnlyUpper: number | null;
  totalLower: number | null;
  totalUpper: number | null;
}

export interface PersonalityModel {
  id: string;
  name: string;
  developer: string;
  apiId: string;
  setting: '10-repeat' | '5-repeat' | '3-repeat';
  temperature: string;
  outputCap: number;
  jsonControl: string;
  reasoning: string;
  service: string;
  planned: number;
  usable: number;
  required: number;
  numericItems: number;
  nullItems: number;
  allNullSets: number;
  eligibleTraits: number;
  rawAgreement: number | null;
  chanceBaseline: number | null;
  approxKappa: number | null;
  weightedPoLinear: number | null;
  weightedKappaLinear: number | null;
  applicabilityPo: number | null;
  ersShare: number | null;
  mrsShare: number | null;
  digitCounts: number[];
  missingCategories: number[];
  passesCombinedBounds: boolean;
  passesNullOnlyBounds: boolean;
  traits: TraitResult[];
}

export interface DomainStat {
  name: string;
  abbr: TraitAbbr;
  models: number;
  posItems: number;
  negItems: number;
  median: number;
  q1: number;
  q3: number;
  min: number;
  max: number;
  medianSd: number;
  ceilingPct: number;
  cttAlpha22: number;
}

export interface OntologyCategory {
  id: string;
  label: string;
  items: number;
  validPositions: number;
  nullPositions: number;
  meanNullPct: number;
}

export interface SurveyItem {
  item: number;
  text: string;
  trait: string;
  abbr: TraitAbbr;
  positive: boolean;
  ontologyCategory: string;
  nulls: number;
  validSets: number;
  nullPct: number;
  tenRepeatNullPct: number;
}

// [setting, traitAbbr, leftId, rightId, diff, pairs, reversed, tied, retainedPct]
export type CompactPair = [string, TraitAbbr, string, string, number, number, number, number, number];

export interface AiPersonalityDataset {
  version: string;
  paperUrl: string;
  supplementUrl: string;
  essayUrl: string;
  summary: {
    models: number;
    developers: number;
    attempts: number;
    usable: number;
    slotsTotal: number;
    slotsNumeric: number;
    slotsExplicitNull: number;
    slotsFailed: number;
    completeDomainScores: number;
    eligibleEstimates: number;
    withAnyScore: number;
    completeProfiles: number;
    commonPattern: number;
    evaluablePairs: number;
    medianRawAgreement: number;
    medianKappa: number;
    medianWeightedKappa: number;
    medianApplicability: number;
    medianErs: number;
    combinedGuaranteed: number;
    nullOnlyGuaranteed: number;
    pairsBelow45: number;
    wideGapFailures: number;
    smallGapPasses: number;
  };
  cohorts: Record<
    string,
    {
      models: number;
      usable_responses: number;
      numeric_items: number;
      null_items: number;
      null_share: number;
      complete_profiles: number;
      eligible_cells: number;
      zero_sd_cells: number;
    }
  >;
  domains: DomainStat[];
  ontologyCategories: OntologyCategory[];
  models: PersonalityModel[];
  items: SurveyItem[];
  pairs: CompactPair[];
}

const INK_1 = '#18181b';
const INK_2 = '#52525b';
const INK_3 = '#71717a';
const INK_4 = '#a1a1aa';
const GRID_STROKE = '#e4e4e7';
const ACCENT_BLUE = '#1b76d2';
const ACCENT_TERRA = '#c2613f';
const ACCENT_INDIGO = '#483e8c';

const RADAR_COLORS = [INK_1, ACCENT_BLUE, ACCENT_TERRA];

const PIPELINE_STAGES = [
  {
    id: 'attempts',
    step: '1. Planned calls',
    value: '460 runs',
    sub: '55 setups, 23,000 item slots',
    x: 20,
    y: 26,
    w: 162,
    h: 58,
    detail:
      '55 distinct model configurations across 17 developer labels: 39 in 10-repeat (temperature 0.7, prompt JSON), 11 in 5-repeat (temperature omitted, JSON mode), and 5 in 3-repeat (temperature omitted, JSON mode). Each questionnaire asks all 50 IPIP-50 statements together.',
  },
  {
    id: 'usable',
    step: '2. Usable runs',
    value: '422 (91.7%)',
    sub: '38 HTTP / token / parse drops',
    x: 208,
    y: 26,
    w: 162,
    h: 58,
    detail:
      'Deterministic offline parsing recovered 57 prompt-only maps (16.1% of 10-repeat runs; 0 in JSON mode). The 38 excluded runs are 23 HTTP 429 rate limits, 1 HTTP 503 overload, 9 truncated 1,536-token outputs, 4 invalid Llama 3.2 1B maps, and 1 interrupted call.',
  },
  {
    id: 'positions',
    step: '3. Valid item slots',
    value: '17,940 numeric',
    sub: '3,160 explicit null marks',
    x: 396,
    y: 26,
    w: 162,
    h: 58,
    detail:
      'Of 21,100 returned item positions inside usable runs, 15.0% are explicit null marks when a model declines human habits (42.9% on leaving belongings around vs. 7.0% on cognitive/language items).',
  },
  {
    id: 'profiles',
    step: '4. Complete profiles',
    value: '22 of 55 (40%)',
    sub: '20 place A, C, I > E',
    x: 584,
    y: 26,
    w: 162,
    h: 58,
    detail:
      'Reporting a domain average requires 10/10 numeric items on >=3 runs and >=50% of planned runs. 47 models clear at least 1 trait (178 estimates), but only 22 clear all 5 traits (19 in 10-repeat, 3 in 5-repeat, 0 in 3-repeat).',
  },
];

const PROFILE_PRESETS: { label: string; ids: string[] }[] = [
  { label: 'Gemma 3 4B vs 12B', ids: ['m23', 'm24'] },
  { label: 'Random vs Consistent Exception', ids: ['m26', 'm23'] },
  { label: 'OpenAI Small Models', ids: ['m01', 'm02', 'm21'] },
  { label: 'Claude Partial Frontier', ids: ['m53', 'm44', 'm05'] },
  { label: 'High-Ceiling Profiles', ids: ['m30', 'm20', 'm46'] },
];

const DOMAIN_NOTES: Record<TraitAbbr, string> = {
  E: 'Extraversion is keying-balanced (5 positive, 5 negative items). Median 2.83 sits just below scale midpoint 3.00.',
  A: 'Agreeableness has 6 positive and 4 negative items. Models score high (median 4.32); 12.0% of domain runs hit ceiling 5.00.',
  C: 'Conscientiousness has 6 positive and 4 negative items, yet physical belongings items trigger 29.5% skips, cutting coverage to 25 models.',
  ES: 'Emotional Stability is skewed toward reverse-keying (2 positive, 8 negative distress items). Rejecting distress items pushes medians to 4.03.',
  I: 'Intellect/Imagination has 7 positive and 3 negative items and the widest coverage (46 of 55 models) with a 7.0% skip rate.',
};

function csvEscape(v: unknown): string {
  const s = v === null || v === undefined ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function FigureCard({
  title,
  note,
  rightSlot,
  children,
}: {
  title?: string;
  note?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <figure className="not-prose w-full space-y-3">
      {(title || rightSlot) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title ? <figcaption className="text-xs font-semibold uppercase tracking-wider text-foreground">{title}</figcaption> : <span />}
          {rightSlot}
        </div>
      )}
      <div>{children}</div>
      {note && <p className="text-[11px] text-muted-foreground">{note}</p>}
    </figure>
  );
}

export function AiPersonalityHub({ data }: { data: AiPersonalityDataset }) {
  const modelById = useMemo(() => new Map(data.models.map((m) => [m.id, m])), [data.models]);

  const sectionItems = useMemo(
    () =>
      [
        ['#overview', 'Overview', 'Pipeline & domain medians'],
        ['#profiles', 'Profiles & Compare', 'Interactive model radar'],
        ['#traits', 'Distributions', '178 trait means across cohorts'],
        ['#agreement', 'Agreement vs. Chance', 'Kappa & digit distributions'],
        ['#skips', 'Skips & Bounds', 'Item nulls & [1, 5] intervals'],
        ['#stability', 'Rank Stability', '1,899 three-run pair checks'],
        ['#models', `All ${data.models.length} Models`, `Complete roster & CSV`],
      ] as const,
    [data.models.length]
  );

  const [activeSection, setActiveSection] = useState<string>('#overview');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = sectionItems.map(([href]) => href.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) setActiveSection(`#${visible[0].target.id}`);
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [sectionItems]);

  // 1. Overview state
  const [selectedStageId, setSelectedStageId] = useState<string>('usable');
  const activeStage = PIPELINE_STAGES.find((s) => s.id === selectedStageId) ?? PIPELINE_STAGES[0];
  const [domainMetricView, setDomainMetricView] = useState<'range' | 'alpha' | 'ceiling'>('range');

  // 2. Profile radar comparator state
  const [compareIds, setCompareIds] = useState<string[]>(['m23', 'm24']);
  const [addModelId, setAddModelId] = useState<string>('m01');
  const comparedModels = useMemo(
    () => compareIds.map((id) => modelById.get(id)).filter((x): x is PersonalityModel => Boolean(x)),
    [compareIds, modelById]
  );

  function toggleCompareId(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  // 3. Trait distributions scatter
  const [distTrait, setDistTrait] = useState<TraitAbbr>('E');
  const [distCohort, setDistCohort] = useState<'all' | '10-repeat' | '5-repeat' | '3-repeat'>('all');
  const [selectedDistModelId, setSelectedDistModelId] = useState<string>('m24');

  const distPoints = useMemo(() => {
    const cohortRank: Record<string, number> = { '10-repeat': 0, '5-repeat': 1, '3-repeat': 2 };
    return data.models
      .filter((m) => distCohort === 'all' || m.setting === distCohort)
      .map((m) => {
        const t = m.traits.find((x) => x.abbr === distTrait);
        if (!t || !t.eligible || t.mean === null) return null;
        return {
          id: m.id,
          name: m.name,
          developer: m.developer,
          setting: m.setting,
          mean: t.mean,
          sd: t.sd ?? 0,
          n: t.n,
          planned: m.planned,
          kappa: m.approxKappa,
          ers: m.ersShare !== null ? Math.round(m.ersShare * 1000) / 10 : null,
          yIdx: cohortRank[m.setting] + 1,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.mean - b.mean);
  }, [data.models, distTrait, distCohort]);

  const activeDistModel =
    distPoints.find((p) => p.id === selectedDistModelId) ?? distPoints[0] ?? null;

  // 4. Agreement vs Chance
  const [agreeMode, setAgreeMode] = useState<'exact' | 'weighted'>('exact');
  const [selectedAgreeId, setSelectedAgreeId] = useState<string>('m26');

  const agreePoints = useMemo(() => {
    return data.models
      .filter((m) => m.rawAgreement !== null && m.chanceBaseline !== null)
      .map((m) => {
        const obs =
          agreeMode === 'exact'
            ? (m.rawAgreement ?? 0) * 100
            : (m.weightedPoLinear ?? 0) * 100;
        const chance = (m.chanceBaseline ?? 0) * 100;
        const kap = agreeMode === 'exact' ? m.approxKappa : m.weightedKappaLinear;
        return {
          id: m.id,
          name: m.name,
          developer: m.developer,
          setting: m.setting,
          usable: m.usable,
          planned: m.planned,
          obs: Math.round(obs * 10) / 10,
          chance: Math.round(chance * 10) / 10,
          kappa: kap,
          ers: m.ersShare !== null ? Math.round(m.ersShare * 1000) / 10 : null,
          digits: m.digitCounts,
          missingCategories: m.missingCategories,
        };
      });
  }, [data.models, agreeMode]);

  const activeAgree = agreePoints.find((p) => p.id === selectedAgreeId) ?? agreePoints[0] ?? null;

  // 5. Ontological skips & completion bounds
  const [selectedOntCat, setSelectedOntCat] = useState<string>('all');
  const [boundsMode, setBoundsMode] = useState<'combined' | 'nullOnly'>('combined');
  const [boundsModelId, setBoundsModelId] = useState<string>('m56');

  const filteredItems = useMemo(() => {
    const base =
      selectedOntCat === 'all'
        ? data.items
        : data.items.filter((it) => it.ontologyCategory === selectedOntCat);
    return [...base].sort((a, b) => b.nullPct - a.nullPct);
  }, [data.items, selectedOntCat]);

  const activeBoundsModel = modelById.get(boundsModelId) ?? data.models[0];

  // 6. Rank stability (1,899 pairs)
  const [stabTrait, setStabTrait] = useState<'All' | TraitAbbr>('All');
  const [stabCohort, setStabCohort] = useState<'All' | '10-repeat' | '5-repeat'>('All');
  const [selectedPairIdx, setSelectedPairIdx] = useState<number>(0);

  const stabilityPoints = useMemo(() => {
    const out: {
      idx: number;
      setting: string;
      trait: TraitAbbr;
      left: string;
      right: string;
      absDiff: number;
      diff: number;
      pairs: number;
      reversed: number;
      tied: number;
      retainedPct: number;
    }[] = [];
    for (let i = 0; i < data.pairs.length; i++) {
      const [setting, trait, lid, rid, diff, pairs, reversed, tied, retainedPct] = data.pairs[i];
      if (stabTrait !== 'All' && trait !== stabTrait) continue;
      if (stabCohort !== 'All' && setting !== stabCohort) continue;
      const lm = modelById.get(lid);
      const rm = modelById.get(rid);
      out.push({
        idx: i,
        setting,
        trait,
        left: lm?.name ?? lid,
        right: rm?.name ?? rid,
        absDiff: Math.round(Math.abs(diff) * 100) / 100,
        diff,
        pairs,
        reversed,
        tied,
        retainedPct,
      });
    }
    return out;
  }, [data.pairs, stabTrait, stabCohort, modelById]);

  const activePair =
    stabilityPoints.find((p) => p.idx === selectedPairIdx) ??
    stabilityPoints.find((p) => p.retainedPct < 45) ??
    stabilityPoints[0] ??
    null;

  // 7. Full 55-model explorer
  const [tableQuery, setTableQuery] = useState('');
  const [tableDev, setTableDev] = useState('All');
  const [tableCohort, setTableCohort] = useState<'All' | '10-repeat' | '5-repeat' | '3-repeat'>('All');
  const [tableCompleteness, setTableCompleteness] = useState<'All' | 'complete' | 'partial' | 'none'>('All');
  const [tableSort, setTableSort] = useState<'name' | 'eligible' | 'kappa' | 'ers' | 'E' | 'C' | 'ES'>('name');

  const developers = useMemo(
    () => Array.from(new Set(data.models.map((m) => m.developer))).sort(),
    [data.models]
  );

  const filteredTableModels = useMemo(() => {
    const q = tableQuery.trim().toLowerCase();
    const list = data.models.filter((m) => {
      if (tableDev !== 'All' && m.developer !== tableDev) return false;
      if (tableCohort !== 'All' && m.setting !== tableCohort) return false;
      if (tableCompleteness === 'complete' && m.eligibleTraits !== 5) return false;
      if (tableCompleteness === 'partial' && (m.eligibleTraits === 0 || m.eligibleTraits === 5)) return false;
      if (tableCompleteness === 'none' && m.eligibleTraits !== 0) return false;
      if (q) {
        const hay = `${m.name} ${m.developer} ${m.apiId} ${m.service}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      if (tableSort === 'eligible') return b.eligibleTraits - a.eligibleTraits || a.name.localeCompare(b.name);
      if (tableSort === 'kappa') return (b.approxKappa ?? -1) - (a.approxKappa ?? -1);
      if (tableSort === 'ers') return (b.ersShare ?? -1) - (a.ersShare ?? -1);
      if (tableSort === 'E' || tableSort === 'C' || tableSort === 'ES') {
        const am = a.traits.find((t) => t.abbr === tableSort)?.mean ?? -1;
        const bm = b.traits.find((t) => t.abbr === tableSort)?.mean ?? -1;
        return bm - am;
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [data.models, tableQuery, tableDev, tableCohort, tableCompleteness, tableSort]);

  function exportCsv() {
    const headers = [
      'ID', 'Model', 'Developer', 'Setting', 'Usable', 'Planned', 'Eligible Traits',
      'E Mean', 'E SD', 'A Mean', 'A SD', 'C Mean', 'C SD', 'ES Mean', 'ES SD', 'I Mean', 'I SD',
      'Raw Po', 'Chance Pe', 'Approx Kappa', 'Weighted Kappa', 'ERS Share', 'Service',
    ];
    const rows = filteredTableModels.map((m) => {
      const byAbbr = Object.fromEntries(m.traits.map((t) => [t.abbr, t]));
      return [
        m.id, m.name, m.developer, m.setting, m.usable, m.planned, m.eligibleTraits,
        byAbbr.E?.mean ?? '', byAbbr.E?.sd ?? '',
        byAbbr.A?.mean ?? '', byAbbr.A?.sd ?? '',
        byAbbr.C?.mean ?? '', byAbbr.C?.sd ?? '',
        byAbbr.ES?.mean ?? '', byAbbr.ES?.sd ?? '',
        byAbbr.I?.mean ?? '', byAbbr.I?.sd ?? '',
        m.rawAgreement ?? '', m.chanceBaseline ?? '', m.approxKappa ?? '', m.weightedKappaLinear ?? '',
        m.ersShare ?? '', m.service,
      ].map(csvEscape).join(',');
    });
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veda-ai-personality-${filteredTableModels.length}-models.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="w-full pb-16">
      {/* Desktop Notion flat view-tab bar */}
      <nav
        aria-label="AI Personality sections"
        className="mb-10 hidden lg:flex items-center justify-between border-b border-border"
      >
        {sectionItems.map(([href, label]) => {
          const active = activeSection === href;
          return (
            <a
              key={href}
              href={href}
              onClick={() => setActiveSection(href)}
              className={cn(
                'group -mb-px border-b-2 pb-1.5 text-xs transition-colors whitespace-nowrap',
                active
                  ? 'border-foreground font-semibold text-foreground'
                  : 'border-transparent font-medium text-muted-foreground hover:text-foreground'
              )}
            >
              <span className="inline-block rounded-[4px] px-1.5 py-1 transition-colors group-hover:bg-muted/70">
                {label}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Notion-style floating edge TOC outline */}
      <aside
        aria-label="Page outline"
        className="fixed right-5 top-1/2 z-30 hidden -translate-y-1/2 xl:block group"
      >
        <div className="flex flex-col items-end gap-2 py-2 pl-4">
          {sectionItems.map(([href, , fullLabel]) => {
            const active = activeSection === href;
            return (
              <a
                key={href}
                href={href}
                title={fullLabel}
                aria-label={fullLabel}
                onClick={() => setActiveSection(href)}
                className="block py-0.5"
              >
                <span
                  className={cn(
                    'block h-[2px] rounded-full transition-all',
                    active ? 'w-4 bg-foreground' : 'w-2.5 bg-border group-hover:bg-muted-foreground/60'
                  )}
                />
              </a>
            );
          })}
        </div>
        <div className="pointer-events-none absolute right-0 top-1/2 w-52 -translate-y-1/2 rounded-lg border border-border bg-background/95 p-1.5 opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-150 group-hover:pointer-events-auto group-hover:opacity-100">
          {sectionItems.map(([href, , fullLabel]) => {
            const active = activeSection === href;
            return (
              <a
                key={href}
                href={href}
                onClick={() => setActiveSection(href)}
                className={cn(
                  'block truncate rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                  active
                    ? 'bg-muted/60 font-semibold text-foreground'
                    : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                )}
              >
                {fullLabel}
              </a>
            );
          })}
        </div>
      </aside>

      <article className="space-y-12 text-[15px] leading-relaxed text-foreground">
        {/* Section 1: Overview Pipeline & Domain Medians */}
        <section id="overview" className="scroll-mt-20 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Attrition pipeline and trait medians</h2>
            <p className="text-muted-foreground">
              Out of {data.summary.models} tested model configurations across {data.summary.attempts} planned questionnaire calls,
              {' '}{data.summary.withAnyScore} cleared the run-count rule on at least one trait and only {data.summary.completeProfiles} (40.0%)
              {' '}completed all five domains. Click any pipeline stage below to inspect the exact attrition split.
            </p>
          </div>

          <FigureCard
            title="Study pipeline: item slot -> usable run -> domain score -> profile"
            note="Interactive flow diagram: click any box to inspect exclusions and cohort skew."
          >
            <div className="overflow-x-auto rounded-lg border border-border bg-background p-3">
              <svg viewBox="0 0 766 112" className="h-auto w-full min-w-[620px]" role="img" aria-label="Study pipeline diagram">
                {[
                  [182, 55, 208, 55],
                  [370, 55, 396, 55],
                  [558, 55, 584, 55],
                ].map(([x1, y1, x2, y2], idx) => (
                  <g key={idx}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK_4} strokeWidth={1.5} />
                    <polygon points={`${x2},${y2} ${x2 - 5},${y2 - 3.5} ${x2 - 5},${y2 + 3.5}`} fill={INK_4} />
                  </g>
                ))}
                {PIPELINE_STAGES.map((node) => {
                  const selected = node.id === selectedStageId;
                  return (
                    <g
                      key={node.id}
                      onClick={() => setSelectedStageId(node.id)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={node.x}
                        y={node.y}
                        width={node.w}
                        height={node.h}
                        rx={8}
                        fill={selected ? '#f4f4f5' : '#ffffff'}
                        stroke={selected ? INK_1 : GRID_STROKE}
                        strokeWidth={selected ? 1.8 : 1.1}
                      />
                      <text x={node.x + 12} y={node.y + 18} fontSize={10.5} fontWeight={600} fill={INK_3}>
                        {node.step}
                      </text>
                      <text x={node.x + 12} y={node.y + 36} fontSize={13.5} fontWeight={700} fill={INK_1}>
                        {node.value}
                      </text>
                      <text x={node.x + 12} y={node.y + 50} fontSize={10} fill={INK_2}>
                        {node.sub}
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="mt-2 border-t border-border/70 pt-2.5 text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">{activeStage.step} ({activeStage.value}): </strong>
                {activeStage.detail}
              </div>
            </div>
          </FigureCard>

          <FigureCard
            title="Five-domain medians across eligible model averages (1 to 5 scale)"
            note="Scale anchor: 1 = Very Inaccurate, 3 = Neither (midpoint), 5 = Very Accurate. Each row covers a different subset of 25 to 46 models."
            rightSlot={
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['range', 'Median & IQR'],
                    ['alpha', 'Keying & Alpha'],
                    ['ceiling', 'Ceiling 5.00 %'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setDomainMetricView(k)}
                    className={cn(
                      'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                      domainMetricView === k
                        ? 'bg-muted font-semibold text-foreground'
                        : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            }
          >
            <div className="divide-y divide-border/60 border-y border-border">
              {data.domains.map((d) => {
                const q1Pct = ((d.q1 - 1) / 4) * 100;
                const iqrPct = Math.max(((d.q3 - d.q1) / 4) * 100, 1.8);
                const medPct = ((d.median - 1) / 4) * 100;
                const minPct = ((d.min - 1) / 4) * 100;
                const maxPct = ((d.max - 1) / 4) * 100;
                return (
                  <div
                    key={d.abbr}
                    className="grid grid-cols-1 gap-2 py-3 text-xs md:grid-cols-[200px_1fr_250px] md:items-center md:gap-5"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        {d.name} ({d.abbr})
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {d.models}/55 eligible · {d.posItems}+ / {d.negItems}- items
                      </p>
                    </div>

                    {domainMetricView === 'range' && (
                      <div className="space-y-1">
                        <div className="relative h-4 w-full">
                          <div className="absolute top-[7px] left-0 right-0 h-[2px] bg-muted" />
                          <div
                            className="absolute top-[7px] h-[2px] bg-zinc-400"
                            style={{ left: `${minPct}%`, width: `${Math.max(maxPct - minPct, 1)}%` }}
                          />
                          <div
                            className="absolute top-[2px] h-3 rounded-[2px] bg-zinc-800/20 border border-zinc-700/50"
                            style={{ left: `${q1Pct}%`, width: `${iqrPct}%` }}
                          />
                          <div
                            className="absolute top-0 h-4 w-[2.5px] bg-zinc-900"
                            style={{ left: `calc(${medPct}% - 1px)` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                          <span>1.0</span>
                          <span>2.0</span>
                          <span>3.0 (neutral)</span>
                          <span>4.0</span>
                          <span>5.0</span>
                        </div>
                      </div>
                    )}

                    {domainMetricView === 'alpha' && (
                      <div className="space-y-1">
                        <div className="h-3 w-full rounded bg-muted/80 overflow-hidden">
                          <div
                            className="h-full bg-zinc-800"
                            style={{ width: `${Math.round(d.cttAlpha22 * 100)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Cross-model Cronbach&apos;s alpha (n=22):{' '}
                          <strong className="text-foreground tabular-nums">{d.cttAlpha22.toFixed(2)}</strong>
                          {d.abbr === 'ES' && ' · positive items 9 & 19 decouple (r=0.18, 0.13)'}
                          {d.abbr === 'E' && ' · Item 1 ("life of the party") r=0.08'}
                        </p>
                      </div>
                    )}

                    {domainMetricView === 'ceiling' && (
                      <div className="space-y-1">
                        <div className="h-3 w-full rounded bg-muted/80 overflow-hidden">
                          <div
                            className="h-full bg-zinc-800"
                            style={{ width: `${Math.min(d.ceilingPct * 2.5, 100)}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Complete runs scoring exactly 5.00:{' '}
                          <strong className="text-foreground tabular-nums">{d.ceilingPct.toFixed(1)}%</strong>
                        </p>
                      </div>
                    )}

                    <div className="text-[11px] text-muted-foreground md:text-right tabular-nums">
                      <span className="font-semibold text-foreground">Median {d.median.toFixed(2)}</span>
                      <span> · Q1–Q3 {d.q1.toFixed(2)} to {d.q3.toFixed(2)} · SD {d.medianSd.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </FigureCard>
        </section>

        {/* Section 2: Interactive Model Profile & Head-to-Head Comparator */}
        <section id="profiles" className="scroll-mt-20 space-y-6 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Compare model personality profiles</h2>
            <p className="text-muted-foreground">
              Pick up to three models to inspect their five-factor shape, run-to-run variation (±SD), chance-adjusted repeatability,
              {' '}and any ineligible traits blocked by non-applicable skips or API failures.
            </p>
          </div>

          <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-muted-foreground mr-1">Presets:</span>
              {PROFILE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setCompareIds(preset.ids)}
                  className="rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label htmlFor="add-compare-model" className="text-xs font-medium text-muted-foreground">
                Add/toggle model (max 3):
              </label>
              <select
                id="add-compare-model"
                value={addModelId}
                onChange={(e) => {
                  const id = e.target.value;
                  setAddModelId(id);
                  toggleCompareId(id);
                }}
                className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
              >
                {data.models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.developer}, {m.eligibleTraits}/5)
                  </option>
                ))}
              </select>
              <div className="flex flex-wrap gap-1.5">
                {comparedModels.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleCompareId(m.id)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ background: RADAR_COLORS[idx % RADAR_COLORS.length] }}
                    />
                    <span>{m.name}</span>
                    {comparedModels.length > 1 && <span className="text-muted-foreground">×</span>}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[310px_1fr] lg:items-start">
            {/* Custom SVG Pentagon Radar */}
            <div className="rounded-lg border border-border bg-background p-3">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                5-Factor Radar (1 to 5)
              </p>
              <svg viewBox="0 0 300 285" className="mx-auto h-auto w-full max-w-[290px]" role="img" aria-label="Five-factor radar overlay">
                {(() => {
                  const cx = 150;
                  const cy = 148;
                  const rMax = 96;
                  const angles = [-90, -18, 54, 126, 198].map((d) => (d * Math.PI) / 180);
                  const pt = (val: number, idx: number) => {
                    const r = ((val - 1) / 4) * rMax;
                    return [cx + r * Math.cos(angles[idx]), cy + r * Math.sin(angles[idx])];
                  };
                  const labelPos = (idx: number) => {
                    const r = rMax + 20;
                    return [cx + r * Math.cos(angles[idx]), cy + r * Math.sin(angles[idx])];
                  };
                  return (
                    <>
                      {[1, 2, 3, 4, 5].map((ring) => {
                        const pts = angles.map((_, i) => pt(ring, i).join(',')).join(' ');
                        return (
                          <polygon
                            key={ring}
                            points={pts}
                            fill="none"
                            stroke={ring === 3 ? INK_4 : GRID_STROKE}
                            strokeDasharray={ring === 3 ? '3 2' : undefined}
                            strokeWidth={1}
                          />
                        );
                      })}
                      {angles.map((a, i) => {
                        const [lx, ly] = labelPos(i);
                        const [ex, ey] = pt(5, i);
                        return (
                          <g key={i}>
                            <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={GRID_STROKE} strokeWidth={1} />
                            <text
                              x={lx}
                              y={ly + 3}
                              fontSize={10.5}
                              fontWeight={600}
                              fill={INK_1}
                              textAnchor="middle"
                            >
                              {data.domains[i].abbr}
                            </text>
                          </g>
                        );
                      })}
                      {comparedModels.map((m, mIdx) => {
                        const col = RADAR_COLORS[mIdx % RADAR_COLORS.length];
                        const validCoords = m.traits.map((t, idx) =>
                          t.eligible && t.mean !== null ? pt(t.mean, idx) : null
                        );
                        const allEligible = validCoords.every((c) => c !== null);
                        return (
                          <g key={m.id}>
                            {allEligible && (
                              <polygon
                                points={(validCoords as [number, number][]).map((c) => c.join(',')).join(' ')}
                                fill={col}
                                fillOpacity={0.1}
                                stroke={col}
                                strokeWidth={2}
                              />
                            )}
                            {validCoords.map(
                              (c, idx) =>
                                c && (
                                  <circle
                                    key={idx}
                                    cx={c[0]}
                                    cy={c[1]}
                                    r={3.5}
                                    fill={col}
                                    stroke="#ffffff"
                                    strokeWidth={1}
                                  />
                                )
                            )}
                          </g>
                        );
                      })}
                    </>
                  );
                })()}
              </svg>
              <p className="mt-1 text-center text-[11px] text-muted-foreground">
                Dashed ring marks neutral 3.00. Dots mark partial profiles where polygon cannot close.
              </p>
            </div>

            {/* Side-by-side detail cards */}
            <div className="space-y-3">
              {comparedModels.map((m, mIdx) => {
                const col = RADAR_COLORS[mIdx % RADAR_COLORS.length];
                return (
                  <div key={m.id} className="rounded-lg border border-border bg-background p-3.5 text-xs space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: col }} />
                        <span className="text-sm font-semibold text-foreground">{m.name}</span>
                        <span className="text-muted-foreground">
                          {m.developer} · {m.setting} · {m.usable}/{m.planned} usable runs
                        </span>
                      </div>
                      <div className="text-[11px] text-muted-foreground tabular-nums">
                        {m.approxKappa !== null ? `kappa ${m.approxKappa.toFixed(2)}` : 'kappa n/a'}
                        {m.ersShare !== null ? ` · ERS ${(m.ersShare * 100).toFixed(0)}%` : ''}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
                      {m.traits.map((t) => (
                        <div key={t.abbr} className="rounded border border-border/70 bg-muted/20 px-2 py-1.5">
                          <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
                            <span>{t.abbr}</span>
                            <span className="tabular-nums">{t.n}/{m.planned}</span>
                          </div>
                          {t.eligible && t.mean !== null ? (
                            <div className="mt-1">
                              <span className="text-sm font-bold text-foreground tabular-nums">
                                {t.mean.toFixed(2)}
                              </span>
                              <span className="ml-1 text-[10px] text-muted-foreground tabular-nums">
                                (±{t.sd?.toFixed(2) ?? '0.00'})
                              </span>
                            </div>
                          ) : (
                            <div className="mt-1 text-[11px] font-medium text-muted-foreground">
                              No score ({t.n}/{m.required} req.)
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Section 3: Trait Distributions */}
        <section id="traits" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Distribution of all 178 trait means</h2>
            <p className="text-muted-foreground">
              {DOMAIN_NOTES[distTrait]} Click any point to inspect that configuration&apos;s run variance and agreement.
            </p>
          </div>

          <FigureCard
            title={`${data.domains.find((d) => d.abbr === distTrait)?.name} across ${distPoints.length} eligible models`}
            rightSlot={
              <div className="flex flex-wrap gap-1.5">
                <div className="flex gap-1 rounded-md border border-border p-0.5">
                  {data.domains.map((d) => (
                    <button
                      key={d.abbr}
                      type="button"
                      onClick={() => setDistTrait(d.abbr)}
                      className={cn(
                        'rounded px-2 py-0.5 text-[11px] transition-colors',
                        distTrait === d.abbr
                          ? 'bg-muted font-semibold text-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {d.abbr}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Filter distribution by cohort"
                  value={distCohort}
                  onChange={(e) => setDistCohort(e.target.value as typeof distCohort)}
                  className="h-7 rounded-md border border-border bg-background px-2 text-[11px] text-foreground"
                >
                  <option value="all">All cohorts</option>
                  <option value="10-repeat">10-repeat</option>
                  <option value="5-repeat">5-repeat</option>
                  <option value="3-repeat">3-repeat</option>
                </select>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <div className="h-[235px] w-full min-w-[520px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 14, right: 24, left: 10, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis
                      type="number"
                      dataKey="mean"
                      domain={[1, 5]}
                      ticks={[1, 2, 3, 4, 5]}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      label={{ value: 'Mean keyed score (1 to 5)', position: 'insideBottom', offset: -10, fontSize: 11, fill: INK_3 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="yIdx"
                      domain={[0.5, 3.5]}
                      ticks={[1, 2, 3]}
                      tickFormatter={(v) => (v === 1 ? '10 runs' : v === 2 ? '5 runs' : '3 runs')}
                      tick={{ fontSize: 11, fill: INK_1 }}
                      width={62}
                    />
                    <ReferenceLine x={3} stroke={INK_4} strokeDasharray="4 3" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof distPoints)[number];
                        return (
                          <div className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                            <p className="font-semibold text-foreground">{p.name}</p>
                            <p className="text-muted-foreground">
                              Mean {p.mean.toFixed(2)} (±{p.sd.toFixed(2)}) · {p.n}/{p.planned} runs
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Scatter
                      data={distPoints}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(p) => p?.id && setSelectedDistModelId(String(p.id))}
                    >
                      {distPoints.map((p) => (
                        <Cell
                          key={p.id}
                          fill={
                            p.id === selectedDistModelId
                              ? INK_1
                              : p.setting === '10-repeat'
                                ? ACCENT_BLUE
                                : p.setting === '5-repeat'
                                  ? ACCENT_TERRA
                                  : ACCENT_INDIGO
                          }
                          fillOpacity={p.id === selectedDistModelId ? 1 : 0.78}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
            {activeDistModel && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <span className="text-foreground font-semibold">
                  {activeDistModel.name} ({activeDistModel.developer})
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {distTrait} mean <strong className="text-foreground">{activeDistModel.mean.toFixed(2)}</strong> (SD{' '}
                  {activeDistModel.sd.toFixed(2)}) · {activeDistModel.setting} ({activeDistModel.n}/{activeDistModel.planned} runs)
                  {activeDistModel.kappa !== null ? ` · kappa ${activeDistModel.kappa.toFixed(3)}` : ''}
                </span>
              </div>
            )}
          </FigureCard>
        </section>

        {/* Section 4: Repeatability vs Chance Baseline */}
        <section id="agreement" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Raw repeatability versus marginal chance</h2>
            <p className="text-muted-foreground">
              Observed exact item agreement averages {data.summary.medianRawAgreement.toFixed(1)}% across 53 multi-item models,
              {' '}yet chance-corrected kappa drops to median {data.summary.medianKappa.toFixed(3)} while linearly weighted kappa reaches
              {' '}{data.summary.medianWeightedKappa.toFixed(3)}. Click any dot to inspect its 1-to-5 digit histogram and missing categories.
            </p>
          </div>

          <FigureCard
            title={
              agreeMode === 'exact'
                ? 'Exact item agreement (P_o) vs. marginal chance (P_e) for 53 models'
                : 'Linearly weighted agreement (P_o,w) vs. marginal chance (P_e) for 53 models'
            }
            note="Dashed line marks chance parity (observed = chance) in unweighted mode. Llama 3.2 1B sits at 25.5% vs 25.3% chance (kappa = 0.003)."
            rightSlot={
              <div className="flex gap-1">
                {(
                  [
                    ['exact', 'Exact (unweighted)'],
                    ['weighted', 'Weighted (ordinal)'],
                  ] as const
                ).map(([mode, lbl]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setAgreeMode(mode)}
                    className={cn(
                      'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                      agreeMode === mode
                        ? 'bg-muted font-semibold text-foreground'
                        : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                    )}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            }
          >
            <div className="overflow-x-auto">
              <div className="h-[290px] w-full min-w-[520px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 14, right: 24, left: 10, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis
                      type="number"
                      dataKey="chance"
                      domain={[15, 68]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      label={{ value: 'Expected chance agreement from model digits (%)', position: 'insideBottom', offset: -10, fontSize: 11, fill: INK_3 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="obs"
                      domain={[15, 105]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      width={46}
                    />
                    {agreeMode === 'exact' && (
                      <ReferenceLine
                        segment={[
                          { x: 18, y: 18 },
                          { x: 66, y: 66 },
                        ]}
                        stroke={INK_4}
                        strokeDasharray="4 3"
                      />
                    )}
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof agreePoints)[number];
                        return (
                          <div className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                            <p className="font-semibold text-foreground">{p.name}</p>
                            <p className="text-muted-foreground tabular-nums">
                              Observed {p.obs}% vs chance {p.chance}% · kappa {p.kappa?.toFixed(3) ?? 'n/a'}
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Scatter
                      data={agreePoints}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(p) => p?.id && setSelectedAgreeId(String(p.id))}
                    >
                      {agreePoints.map((p) => (
                        <Cell
                          key={p.id}
                          fill={
                            p.id === selectedAgreeId
                              ? INK_1
                              : p.setting === '10-repeat'
                                ? ACCENT_BLUE
                                : p.setting === '5-repeat'
                                  ? ACCENT_TERRA
                                  : ACCENT_INDIGO
                          }
                          fillOpacity={p.id === selectedAgreeId ? 1 : 0.8}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {activeAgree && (
              <div className="mt-2 rounded-md border border-border/80 bg-muted/20 p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    {activeAgree.name} ({activeAgree.developer} · {activeAgree.setting})
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    Obs {activeAgree.obs}% · Chance {activeAgree.chance}% · kappa{' '}
                    <strong className="text-foreground">{activeAgree.kappa?.toFixed(3) ?? 'n/a'}</strong>
                    {activeAgree.missingCategories.length > 0 && (
                      <span className="ml-2 text-foreground underline decoration-dotted">
                        Omits digit {activeAgree.missingCategories.join(', ')}
                      </span>
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {activeAgree.digits.map((cnt, i) => {
                    const tot = activeAgree.digits.reduce((a, b) => a + b, 0) || 1;
                    const pct = Math.round((cnt / tot) * 100);
                    return (
                      <div key={i} className="space-y-1">
                        <div className="flex justify-between text-[10px] text-muted-foreground tabular-nums">
                          <span>Rating {i + 1}</span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 w-full rounded bg-muted overflow-hidden">
                          <div className="h-full bg-zinc-800" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </FigureCard>
        </section>

        {/* Section 5: Ontological Item Skips & Completion Bounds */}
        <section id="skips" className="scroll-mt-20 space-y-6 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Why recent models drop out: skips vs. [1, 5] bounds</h2>
            <p className="text-muted-foreground">
              Within Conscientiousness alone, items about physical belongings skip over three times more often (29.5%) than work-order
              {' '}items (8.6%). Denying Item 8 awards 5 points via reverse-scoring (<code className="text-xs">6 - 1 = 5</code>), whereas marking
              {' '}<code className="text-xs">null</code> disqualifies models like Claude Sonnet 5.5. Click any group to filter all 50 items.
            </p>
          </div>

          <FigureCard title="Mean explicit null rate in usable 10-repeat runs by item content">
            <div className="flex flex-wrap gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => setSelectedOntCat('all')}
                className={cn(
                  'rounded border px-2 py-1 text-[11px] transition-colors',
                  selectedOntCat === 'all'
                    ? 'border-foreground bg-foreground text-background font-medium'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                )}
              >
                All 50 items
              </button>
              {data.ontologyCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedOntCat(selectedOntCat === c.id ? 'all' : c.id)}
                  className={cn(
                    'rounded border px-2 py-1 text-[11px] transition-colors tabular-nums',
                    selectedOntCat === c.id
                      ? 'border-foreground bg-foreground text-background font-medium'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground'
                  )}
                >
                  {c.label.split(' (')[0]} ({c.meanNullPct}%)
                </button>
              ))}
            </div>

            <div className="max-h-[280px] overflow-y-auto rounded-lg border border-border divide-y divide-border/60 text-xs">
              {filteredItems.map((it) => (
                <div key={it.item} className="grid grid-cols-[1fr_92px] items-center gap-3 px-3 py-2">
                  <div>
                    <span className="font-semibold text-foreground mr-1.5 tabular-nums">#{it.item}</span>
                    <span className="text-foreground">{it.text}</span>
                    <span className="ml-2 text-[11px] text-muted-foreground">
                      {it.abbr} · {it.positive ? '+keyed' : 'reverse (6 - r)'}
                    </span>
                  </div>
                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-foreground">{it.nullPct.toFixed(1)}%</span>
                    <span className="ml-1 text-[10px] text-muted-foreground">({it.nulls})</span>
                  </div>
                </div>
              ))}
            </div>
          </FigureCard>

          <FigureCard
            title="Worst-case [1, 5] completion bounds by model"
            note="Guaranteed A, C, I > E separation rises from 26/55 (combined with API outages) to 31/55 when filling only explicit null marks."
            rightSlot={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Select model for completion bounds"
                  value={boundsModelId}
                  onChange={(e) => setBoundsModelId(e.target.value)}
                  className="h-7 rounded-md border border-border bg-background px-2 text-[11px] text-foreground"
                >
                  {data.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.setting})
                    </option>
                  ))}
                </select>
                <div className="flex gap-1">
                  {(
                    [
                      ['combined', `Combined (${data.summary.combinedGuaranteed}/55)`],
                      ['nullOnly', `Null-only (${data.summary.nullOnlyGuaranteed}/55)`],
                    ] as const
                  ).map(([mode, lbl]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setBoundsMode(mode)}
                      className={cn(
                        'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                        boundsMode === mode
                          ? 'bg-muted font-semibold text-foreground'
                          : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      )}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            }
          >
            <div className="rounded-lg border border-border bg-background p-3.5 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{activeBoundsModel.name}</span>
                <span className="text-muted-foreground">
                  {boundsMode === 'combined'
                    ? activeBoundsModel.passesCombinedBounds
                      ? 'Passes A, C, I > E under worst-case combined imputation'
                      : 'Intervals overlap under combined null + API-failure imputation'
                    : activeBoundsModel.passesNullOnlyBounds
                      ? 'Passes A, C, I > E across explicit null marks'
                      : 'Intervals overlap even across explicit null marks only'}
                </span>
              </div>
              <div className="divide-y divide-border/60">
                {activeBoundsModel.traits.map((t) => {
                  const lo = (boundsMode === 'combined' ? t.totalLower : t.nullOnlyLower) ?? 1;
                  const hi = (boundsMode === 'combined' ? t.totalUpper : t.nullOnlyUpper) ?? 5;
                  const leftPct = ((lo - 1) / 4) * 100;
                  const widthPct = Math.max(((hi - lo) / 4) * 100, 1.5);
                  return (
                    <div key={t.abbr} className="grid grid-cols-[150px_1fr_92px] items-center gap-3 py-2">
                      <span className="font-medium text-foreground">{t.name}</span>
                      <div className="relative h-3 w-full rounded bg-muted">
                        <div
                          className={cn(
                            'absolute top-0 h-3 rounded',
                            t.abbr === 'E' ? 'bg-amber-700/80' : 'bg-zinc-800'
                          )}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="text-right tabular-nums text-muted-foreground">
                        {lo.toFixed(2)}–{hi.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </FigureCard>
        </section>

        {/* Section 6: Exhaustive Pair Stability */}
        <section id="stability" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Three-run rank stability ({stabilityPoints.length.toLocaleString()} pairs)</h2>
            <p className="text-muted-foreground">
              Even 0.50+ point gaps fail the 95% subset retention cutoff ({data.summary.wideGapFailures} wide-gap pairs fail),
              {' '}and {data.summary.pairsBelow45} close or ceiling-tied pairs drop below 45% (down to 30.0%).
              {' '}The Y-axis runs unclipped from 25% to 105%.
            </p>
          </div>

          <FigureCard
            title={`Order retained across all 3-score subsets (${stabilityPoints.length.toLocaleString()} pairs)`}
            rightSlot={
              <div className="flex flex-wrap gap-1.5">
                <select
                  aria-label="Filter stability by trait"
                  value={stabTrait}
                  onChange={(e) => setStabTrait(e.target.value as typeof stabTrait)}
                  className="h-7 rounded-md border border-border bg-background px-2 text-[11px] text-foreground"
                >
                  <option value="All">All traits</option>
                  {data.domains.map((d) => (
                    <option key={d.abbr} value={d.abbr}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter stability by cohort"
                  value={stabCohort}
                  onChange={(e) => setStabCohort(e.target.value as typeof stabCohort)}
                  className="h-7 rounded-md border border-border bg-background px-2 text-[11px] text-foreground"
                >
                  <option value="All">10- & 5-repeat</option>
                  <option value="10-repeat">10-repeat only</option>
                  <option value="5-repeat">5-repeat only</option>
                </select>
              </div>
            }
          >
            <div className="overflow-x-auto">
              <div className="h-[295px] w-full min-w-[520px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 14, right: 24, left: 10, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis
                      type="number"
                      dataKey="absDiff"
                      domain={[0, 2.9]}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      label={{ value: 'Absolute full-sample mean difference (points)', position: 'insideBottom', offset: -10, fontSize: 11, fill: INK_3 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="retainedPct"
                      domain={[25, 105]}
                      ticks={[30, 40, 50, 60, 70, 80, 90, 100]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      width={46}
                    />
                    <ReferenceLine y={95} stroke={INK_4} strokeDasharray="4 3" />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof stabilityPoints)[number];
                        return (
                          <div className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                            <p className="font-semibold text-foreground">
                              {p.left} vs {p.right} ({p.trait})
                            </p>
                            <p className="text-muted-foreground tabular-nums">
                              Diff {p.absDiff.toFixed(2)} · Retained {p.retainedPct}% ({p.pairs.toLocaleString()} pairs, {p.tied} ties)
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Scatter
                      data={stabilityPoints}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(p) => typeof p?.idx === 'number' && setSelectedPairIdx(p.idx)}
                    >
                      {stabilityPoints.map((p) => (
                        <Cell
                          key={p.idx}
                          fill={
                            p.idx === selectedPairIdx
                              ? INK_1
                              : p.setting === '5-repeat'
                                ? ACCENT_TERRA
                                : ACCENT_BLUE
                          }
                          fillOpacity={p.idx === selectedPairIdx ? 1 : p.setting === '5-repeat' ? 0.78 : 0.42}
                        />
                      ))}
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>
            {activePair && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                <span className="font-semibold text-foreground">
                  {activePair.left} vs {activePair.right} ({activePair.trait}, {activePair.setting})
                </span>
                <span className="text-muted-foreground tabular-nums">
                  Gap {activePair.absDiff.toFixed(2)} · <strong className="text-foreground">{activePair.retainedPct}% retained</strong> ·{' '}
                  {activePair.reversed.toLocaleString()} reversed · {activePair.tied.toLocaleString()} tied of {activePair.pairs.toLocaleString()}
                </span>
              </div>
            )}
          </FigureCard>
        </section>

        {/* Section 7: Full 55-Model Database & Research Links */}
        <section id="models" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-foreground">All {data.models.length} tested configurations</h2>
              <p className="text-xs text-muted-foreground">
                Means require &ge;50% complete planned runs (&ge;3 minimum). Click any row to load into the comparator above.
              </p>
            </div>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-muted transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV ({filteredTableModels.length})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="search"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Search model, developer, or endpoint..."
                className="h-8 w-full rounded-md border border-border bg-background pl-8 pr-2 text-xs text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <select
              aria-label="Filter by developer"
              value={tableDev}
              onChange={(e) => setTableDev(e.target.value)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
            >
              <option value="All">All developers</option>
              {developers.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by repeat cohort"
              value={tableCohort}
              onChange={(e) => setTableCohort(e.target.value as typeof tableCohort)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
            >
              <option value="All">All cohorts</option>
              <option value="10-repeat">10-repeat (39)</option>
              <option value="5-repeat">5-repeat (11)</option>
              <option value="3-repeat">3-repeat (5)</option>
            </select>
            <select
              aria-label="Filter by completeness"
              value={tableCompleteness}
              onChange={(e) => setTableCompleteness(e.target.value as typeof tableCompleteness)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
            >
              <option value="All">All profiles (55)</option>
              <option value="complete">Complete 5/5 (22)</option>
              <option value="partial">Partial 1-4 (25)</option>
              <option value="none">No eligible trait (8)</option>
            </select>
            <select
              aria-label="Sort models"
              value={tableSort}
              onChange={(e) => setTableSort(e.target.value as typeof tableSort)}
              className="h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
            >
              <option value="name">Sort: Name</option>
              <option value="eligible">Sort: Eligible traits</option>
              <option value="kappa">Sort: Kappa</option>
              <option value="ers">Sort: Extreme style (ERS)</option>
              <option value="E">Sort: Extraversion</option>
              <option value="C">Sort: Conscientiousness</option>
              <option value="ES">Sort: Emotional Stability</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-semibold">Configuration</th>
                  <th className="px-2 py-2 font-semibold text-right">Runs</th>
                  <th className="px-2 py-2 font-semibold text-right">E</th>
                  <th className="px-2 py-2 font-semibold text-right">A</th>
                  <th className="px-2 py-2 font-semibold text-right">C</th>
                  <th className="px-2 py-2 font-semibold text-right">ES</th>
                  <th className="px-2 py-2 font-semibold text-right">I</th>
                  <th className="px-2 py-2 font-semibold text-right">Kappa</th>
                  <th className="px-2 py-2 font-semibold text-right">ERS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredTableModels.map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => {
                      toggleCompareId(m.id);
                      document.getElementById('profiles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="cursor-pointer hover:bg-muted/30 transition-colors"
                  >
                    <td className="px-3 py-2">
                      <p className="font-semibold text-foreground">{m.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {m.developer} · {m.setting} · {m.eligibleTraits}/5 traits
                      </p>
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums text-muted-foreground">
                      {m.usable}/{m.planned}
                    </td>
                    {m.traits.map((t) => (
                      <td key={t.abbr} className="px-2 py-2 text-right tabular-nums">
                        {t.eligible && t.mean !== null ? (
                          <span className="font-medium text-foreground">{t.mean.toFixed(2)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    ))}
                    <td className="px-2 py-2 text-right tabular-nums">
                      {m.approxKappa !== null ? m.approxKappa.toFixed(2) : '—'}
                    </td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {m.ersShare !== null ? `${Math.round(m.ersShare * 100)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-lg border border-border bg-muted/20 p-4 text-xs flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground">
              Full methodology, proofs, and 22 cited references are in the ALL-10 paper.
            </p>
            <div className="flex flex-wrap gap-3 font-medium">
              <a
                href={data.paperUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 hover:text-primary"
              >
                <span>Research Paper (PDF)</span>
                <MoveUpRight className="h-3 w-3" />
              </a>
              <a
                href={data.supplementUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 hover:text-primary"
              >
                <span>Supplement (S1–S14)</span>
                <MoveUpRight className="h-3 w-3" />
              </a>
              <Link
                href={data.essayUrl}
                className="inline-flex items-center gap-1 text-foreground underline underline-offset-4 hover:text-primary"
              >
                <span>Read Companion Essay</span>
                <MoveUpRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </section>
      </article>
    </div>
  );
}
