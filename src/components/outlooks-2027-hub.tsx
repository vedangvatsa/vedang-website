'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  ReferenceLine,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  LabelList,
  Cell,
} from 'recharts';
import { Search, MoveUpRight, Download, ChevronDown, ChevronUp, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  computeNgrams,
  computeNumericStats,
  computeTopicShares,
  computeThemeGraph,
  computeRegionStances,
  computeTechAndMacroTrends,
  computeSectorBreakdowns,
  computeTopRisks,
  type SectorBreakdown,
} from '@/lib/outlooks-2027-analysis';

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
    chinaGdp: string | null;
    indiaGdp: string | null;
    japanGdp: string | null;
    usInflation: string | null;
    fedRate: string | null;
    ecbRate: string | null;
    us10y: string | null;
    sp500: number | string | null;
    gold: string | null;
    oil: string | null;
    aiCapex: string | null;
    fx: string | null;
    epsGrowth: string | null;
  };
  keyCalls: string[];
  topRisks: string[];
  themes: string[];
  notableQuote: string | null;
}

export interface PrimaryOutlook {
  author: string;
  affiliation: string;
  sourceKind: 'Individual' | 'Institution';
  sourceTitle: string;
  sourceUrl: string;
  theme: string;
  date: string;
  text: string;
}

export interface Outlooks2027Dataset {
  updatedAt: string;
  institutionCount: number;
  institutions: InstitutionOutlook[];
  xPredictions: {
    sourceNote: string;
    totalPredictionsIndexed: number;
    totalPeopleIndexed: number;
    themeBreakdown: { theme: string; predictions: number; people: number }[];
    consensus: { title: string; summary: string; voices: string[] }[];
    splits: { topic: string; bullSide: string; cautiousSide: string }[];
    predictions: PrimaryOutlook[];
  };
  faultLines: {
    title: string;
    wallStreet: string;
    siliconValley: string;
    signal: string;
  }[];
  regionalConsensus: {
    region: string;
    gdpRange: string;
    typical: string;
    inflation: string;
    policy: string;
    sources: string;
  }[];
  centralBankSplit: {
    camp: string;
    firms: string;
    call: string;
  }[];
  aiCreditLedger: {
    institution: string;
    metric: string;
    figure: string;
    note: string;
  }[];
  calendar2027: {
    window: string;
    event: string;
    whyItMatters: string;
  }[];
}

type CompareMode = 'all' | 'numbers';
type MetricChartId = 'sp500' | 'gold' | 'aiCapex' | 'usGdp' | 'globalGdp' | 'us10y' | 'oil';
type StanceDim = keyof InstitutionOutlook['stance'];

const INK_1 = '#18181b';
const INK_2 = '#52525b';
const INK_3 = '#71717a';
const INK_4 = '#d4d4d8';
const TRACK_BG = '#f4f4f5';
const GRID_STROKE = '#e4e4e7';

function stanceBucket(val: string): 'Positive' | 'Balanced' | 'Cautious' | 'NotStated' {
  if (val === 'Bullish' || val === 'Overweight' || val === 'Constructive') return 'Positive';
  if (val === 'Selective' || val === 'Neutral') return 'Balanced';
  if (val === 'Cautious' || val === 'Underweight' || val === 'Skeptical' || val === 'Bearish') return 'Cautious';
  return 'NotStated';
}

function stanceTextClass(val: string): string {
  const b = stanceBucket(val);
  if (b === 'Positive') return 'text-foreground font-medium';
  if (b === 'Cautious') return 'text-foreground/75 font-medium underline decoration-dotted decoration-muted-foreground/50 underline-offset-2';
  if (b === 'Balanced') return 'text-foreground/85';
  return 'text-muted-foreground';
}

function parseSp500Num(val: number | string | null): number | null {
  if (typeof val === 'number') return val;
  if (!val) return null;
  const nums = String(val).replace(/,/g, '').match(/\d{4}/g);
  return nums && nums.length > 0 ? Number(nums[0]) : null;
}

function countForecasts(inst: InstitutionOutlook): number {
  return Object.values(inst.forecasts).filter((v) => v !== null && v !== '').length;
}

const METRIC_SERIES: Record<
  MetricChartId,
  {
    label: string;
    title: string;
    note?: string;
    domain: [number, number];
    unit: (v: number) => string;
    rows: { firm: string; value: number; label: string }[];
  }
> = {
  sp500: {
    label: 'S&P 500',
    title: 'Year-end 2027 S&P 500 targets (19)',
    domain: [7200, 9200],
    unit: (v) => v.toLocaleString(),
    rows: [
      { firm: 'Franklin Templeton', value: 7600, label: '7,400-7,800' },
      { firm: 'J.P. Morgan Research', value: 7700, label: '7,700 (Dec)' },
      { firm: 'UBS GWM', value: 7700, label: '7,700 (Dec)' },
      { firm: 'Bank of America', value: 7800, label: '7,800' },
      { firm: 'Evercore ISI', value: 7900, label: '7,900' },
      { firm: 'Deutsche Bank PB', value: 8200, label: '8,200' },
      { firm: 'Jefferies', value: 8200, label: '8,200' },
      { firm: 'KKR', value: 8200, label: '8,200' },
      { firm: 'BMO Private', value: 8300, label: '8,300' },
      { firm: 'Citi', value: 8300, label: '8,300' },
      { firm: 'Wells Fargo', value: 8300, label: '8,200 to 8,400' },
      { firm: 'Pictet AM', value: 8350, label: '8,350' },
      { firm: 'Standard Chartered', value: 8400, label: '8,400' },
      { firm: 'Societe Generale', value: 8500, label: '8,500' },
      { firm: 'Yardeni Research', value: 8500, label: '8,500 (to 9,000)' },
      { firm: 'Oppenheimer', value: 8550, label: '8,550' },
      { firm: 'J.P. Morgan Wealth', value: 8600, label: '8,600 (base)' },
      { firm: 'Morgan Stanley', value: 8700, label: '8,700' },
      { firm: 'Fundstrat', value: 8900, label: '8,900' },
    ],
  },
  gold: {
    label: 'Gold',
    title: 'Gold 2027 targets ($/oz)',
    domain: [3500, 5400],
    unit: (v) => `$${v.toLocaleString()}/oz`,
    rows: [
      { firm: 'State Street', value: 4000, label: '~$4,000' },
      { firm: 'Standard Chartered', value: 4300, label: '$4,300' },
      { firm: 'Wells Fargo', value: 4400, label: '$4,300 to $4,500' },
      { firm: 'Deutsche Bank PB', value: 4500, label: '$4,500' },
      { firm: 'J.P. Morgan Research', value: 4500, label: '$4,500 (Q4 2027)' },
      { firm: 'Pictet AM', value: 4500, label: '~$4,500' },
      { firm: 'UBS', value: 5000, label: '$5,000' },
    ],
  },
  aiCapex: {
    label: 'AI Spending',
    title: '2027 cloud and data-center spending ($T)',
    note: 'Excludes Gartner $4.05T total AI spending.',
    domain: [0, 2.0],
    unit: (v) => `$${v.toFixed(1)}T`,
    rows: [
      { firm: 'J.P. Morgan AM', value: 1.1, label: '$1.1T' },
      { firm: 'State Street', value: 1.1, label: '>$1.1T' },
      { firm: 'Standard Chartered', value: 1.2, label: '$1.2T' },
      { firm: 'Merrill Lynch', value: 1.4, label: '>$1.4T' },
      { firm: 'UBS', value: 1.4, label: '$1.4T' },
      { firm: 'Barclays Private Bank', value: 1.5, label: '>$1.5T' },
      { firm: 'Morgan Stanley', value: 1.7, label: '$1.7T' },
      { firm: 'Pictet AM', value: 1.7, label: '$1.7T' },
    ],
  },
  usGdp: {
    label: 'US GDP',
    title: '2027 US real GDP growth (%)',
    domain: [0, 3.5],
    unit: (v) => `${v.toFixed(1)}%`,
    rows: [
      { firm: 'J.P. Morgan AM', value: 1.6, label: '1.6%' },
      { firm: 'CIBC Economics', value: 1.9, label: '1.9%' },
      { firm: 'BlackRock', value: 2.0, label: '~2.0%' },
      { firm: 'BNY Mellon', value: 2.0, label: '~2.0%' },
      { firm: 'Credit Agricole', value: 2.0, label: '2.0%' },
      { firm: 'Moodys', value: 2.0, label: '~2.0%' },
      { firm: 'MUFG Bank', value: 2.0, label: '<=2.0%' },
      { firm: 'Barclays PB', value: 2.1, label: '2.1%' },
      { firm: 'Deutsche Bank PB', value: 2.1, label: '2.1%' },
      { firm: 'DWS', value: 2.1, label: '2.1%' },
      { firm: 'World Bank', value: 2.1, label: '2.1%' },
      { firm: 'Goldman Sachs', value: 2.2, label: '2.0% to 2.4%' },
      { firm: 'Wells Fargo', value: 2.2, label: '2.2%' },
      { firm: 'Aviva Investors', value: 2.3, label: '2.3%' },
      { firm: 'HSBC GIR', value: 2.3, label: '2.3%' },
      { firm: 'IMF', value: 2.3, label: '2.3%' },
      { firm: 'ING', value: 2.3, label: '2.3%' },
      { firm: 'Merrill Lynch', value: 2.3, label: '2.3%' },
      { firm: 'UBS', value: 2.3, label: '2.3%' },
      { firm: 'OECD', value: 2.4, label: '2.4%' },
      { firm: 'Scotiabank', value: 2.4, label: '2.4%' },
      { firm: 'US Fed (official)', value: 2.5, label: '2.5% (Q4/Q4)' },
      { firm: 'Franklin Templeton', value: 2.5, label: '2.5%' },
      { firm: 'UniCredit', value: 2.5, label: '2.5%' },
      { firm: 'Danske Bank', value: 2.6, label: '2.6%' },
      { firm: 'BNP Paribas', value: 2.8, label: '2.8%' },
      { firm: 'Vanguard', value: 3.0, label: '3.0% (Q4/Q4)' },
    ],
  },
  globalGdp: {
    label: 'Global GDP',
    title: '2027 global real GDP growth (%)',
    domain: [2.0, 3.8],
    unit: (v) => `${v.toFixed(1)}%`,
    rows: [
      { firm: 'HSBC AM', value: 2.7, label: '2.7%' },
      { firm: 'J.P. Morgan GR', value: 2.7, label: '2.7%' },
      { firm: 'Pictet AM', value: 2.7, label: '2.7%' },
      { firm: 'Goldman Sachs', value: 2.8, label: '2.8%' },
      { firm: 'World Bank', value: 2.8, label: '2.8%' },
      { firm: 'UN DESA', value: 2.9, label: '2.9% (Sep 2026)' },
      { firm: 'Allianz', value: 3.0, label: '~3.0%' },
      { firm: 'Oxford Economics', value: 3.0, label: '3.0%' },
      { firm: 'State Street', value: 3.0, label: '3.0%' },
      { firm: 'Wells Fargo', value: 3.0, label: '3.0%' },
      { firm: 'Barclays PB', value: 3.2, label: '3.2%' },
      { firm: 'Amundi', value: 3.3, label: '3.3%' },
      { firm: 'OECD', value: 3.3, label: '3.3%' },
      { firm: 'Deutsche Bank PB', value: 3.4, label: '3.4%' },
      { firm: 'DWS', value: 3.4, label: '3.4%' },
      { firm: 'EY-Parthenon', value: 3.4, label: '3.4%' },
      { firm: 'IMF', value: 3.4, label: '3.4%' },
      { firm: 'Merrill Lynch', value: 3.4, label: '3.4%' },
      { firm: 'UBS', value: 3.5, label: '3.5%' },
    ],
  },
  us10y: {
    label: '10Y Yield',
    title: '2027 10-year US Treasury yield targets (%)',
    domain: [4.0, 5.6],
    unit: (v) => `${v.toFixed(2)}%`,
    rows: [
      { firm: 'Pictet AM', value: 4.5, label: '4.5% (spike to 5.5%)' },
      { firm: 'Goldman Sachs AM', value: 4.6, label: '4.6%' },
      { firm: 'Deutsche Bank PB', value: 4.7, label: '4.70%' },
      { firm: 'Allianz', value: 4.75, label: '4.5% to 5.0%' },
      { firm: 'BNY Mellon', value: 4.75, label: '4.5% to 5.0%' },
      { firm: 'Charles Schwab', value: 4.75, label: '4.5% to 5.0%' },
      { firm: 'Bank of America', value: 4.75, label: '4.75%' },
      { firm: 'ING', value: 4.75, label: '4.75%' },
      { firm: 'UBS', value: 4.75, label: '4.75%' },
      { firm: 'Standard Chartered', value: 4.875, label: '4.75% to 5.00%' },
      { firm: 'BlackRock', value: 5.0, label: '>5.0%' },
      { firm: 'State Street', value: 5.0, label: '~5.0% norm' },
      { firm: 'UniCredit', value: 5.0, label: '~5.00%' },
      { firm: 'Franklin Templeton', value: 5.25, label: '5.25%' },
      { firm: 'Wells Fargo', value: 5.25, label: '5.00% to 5.50%' },
    ],
  },
  oil: {
    label: 'Oil',
    title: '2027 oil price targets ($/bbl)',
    note: 'Brent crude unless marked WTI.',
    domain: [60, 115],
    unit: (v) => `$${v}/bbl`,
    rows: [
      { firm: 'Standard Chartered', value: 70, label: '$70 WTI (12m)' },
      { firm: 'J.P. Morgan AM', value: 75, label: '~$75 (year-end)' },
      { firm: 'Morgan Stanley', value: 75, label: '~$75 (Q4 2027)' },
      { firm: 'ING', value: 77, label: '$77 Brent avg' },
      { firm: 'Deutsche Bank PB', value: 79, label: '$79 Brent' },
      { firm: 'Bank of America', value: 80, label: '$80 Brent avg' },
      { firm: 'RBC Capital Markets', value: 80, label: '$70 / $80 / $100+ Brent' },
      { firm: 'Goldman Sachs AM', value: 82.5, label: '$80 to $85 Brent' },
      { firm: 'U.S. EIA', value: 85, label: '$85 Brent' },
      { firm: 'Wells Fargo', value: 85, label: '$80 to $90 Brent' },
      { firm: 'Credit Agricole', value: 95, label: '~$95' },
      { firm: "Moody's", value: 100, label: '$90 to $110 (early 2027)' },
    ],
  },
};

const TRANSMISSION_NODES = [
  {
    id: 'oil',
    label: 'Oil & Hormuz',
    sub: '$70 to $110 a barrel',
    x: 9, y: 12, w: 172, h: 56,
    summary: "Oil passing through the Strait of Hormuz dropped from 21 million to 5 million barrels a day (Apollo). Moody's models $90 to $110 a barrel early in 2027 and Credit Agricole assumes ~$95; ING, J.P. Morgan, and Standard Chartered model easing toward $70 to $77 later.",
    firms: ['Apollo', "Moody's", 'Credit Agricole', 'ING', 'Standard Chartered', 'RBC Capital Markets'],
  },
  {
    id: 'inflation',
    label: 'Sticky Inflation',
    sub: '2.4% to 3.0% US',
    x: 199, y: 12, w: 172, h: 56,
    summary: 'ING expects US inflation falling to 1.8% by late 2027; Wells Fargo expects 3.0% in December 2027; NatWest flags Bank of England estimates near ~5% UK inflation at mid-2027.',
    firms: ['Wells Fargo', 'ING', 'Aviva Investors', 'Danske Bank', 'RBC Capital Markets', 'NatWest'],
  },
  {
    id: 'cb',
    label: 'Central Banks',
    sub: 'Year-end Fed: 4.00% to 5.00%',
    x: 389, y: 12, w: 172, h: 56,
    summary: 'Widest split across rate forecasts: Wells Fargo models 3 US Fed hikes to 4.75% to 5.00%; ABN AMRO models a 0.25% cut in December 2027.',
    firms: ['Wells Fargo', 'Allianz', 'ABN AMRO', 'ING', 'Goldman Sachs', 'Standard Chartered'],
  },
  {
    id: 'yields',
    label: '10Y Treasury Yields',
    sub: '4.5% to 5.5% (2027)',
    x: 579, y: 12, w: 172, h: 56,
    summary: "US budget deficits (5% to 8% of GDP), the Spring debt-ceiling deadline, and France's April 2027 election hold 10-year US Treasury yield targets between 4.5% (Pictet) and 5.0% to 5.5% (Wells Fargo).",
    firms: ['BlackRock', 'Wells Fargo', 'BNY Mellon', 'ABN AMRO', 'Lazard', 'Pictet AM'],
  },
  {
    id: 'ai',
    label: 'AI Spending & Debt',
    sub: '2027 data-center capex',
    x: 65, y: 122, w: 186, h: 58,
    summary: 'Debt rises from 25% to 40% of AI capex (Standard Chartered); AI issuers hit 49% of YTD net investment-grade issuance as of June 2026 (Apollo). RBC flags 5 to 7 year gas-turbine waits; HCLTech, HANetf, and mPower track 2nm/ASIC/HBM4, nuclear SMR, and orbital power limits.',
    firms: ['Apollo', 'Standard Chartered', 'Pictet AM', 'RBC Capital Markets', 'HCLTech', 'HANetf', 'mPower Tech'],
  },
  {
    id: 'equities',
    label: 'Stocks, Crypto & Assets',
    sub: 'Year-end 2027: 7,400 to 8,900',
    x: 287, y: 122, w: 186, h: 58,
    summary: 'Tech drives 80% of 2027 S&P 500 profit growth (Schwab) while institutions broaden into industrials, India, and Japan. In crypto, 21Shares forecasts tokenized RWAs rising from $6.3T (~$5T in summary) to $15T, while CoinShares sees BTC range-bound until Fed cuts.',
    firms: ['Morgan Stanley', 'Standard Chartered', 'Citi', 'UBS', '21Shares', 'CoinShares', 'Bitwise'],
  },
  {
    id: 'cyber',
    label: 'Agents, Cyber & Quantum',
    sub: '230-outlook focus',
    x: 509, y: 122, w: 186, h: 58,
    summary: 'Agent teams (a16z, Menlo), physical AI (~63k humanoids, ABI Research), and pharma agents (IQVIA) scale alongside machine-speed attacks (Check Point, Fortinet, Deloitte) and 2027 post-quantum migration (Quantum.Tech, IonQ, QuEra).',
    firms: ['Andreessen Horowitz', 'Theory Ventures', 'Check Point', 'Fortinet', 'Deloitte', 'Quantum.Tech', 'Stanford HAI'],
  },
];

const AI_FUNNEL_STAGES = [
  { step: '1. Spending', value: '$1.1T to $1.7T', sub: '2027 buildout', detail: 'Cloud and data-center spending ranges from $1.1T (J.P. Morgan AM, State Street) to $1.2T (Standard Chartered), $1.4T (Merrill Lynch, UBS), over $1.5T (Barclays Private Bank), and $1.7T (Morgan Stanley, Pictet).' },
  { step: '2. Borrowing', value: '25% to 40%', sub: 'AI capex funded by debt', detail: 'Standard Chartered expects debt to cover 40% of AI capital spending in 2027, up from 25% in 2026. Pictet cites a Bank of England warning of over $4T in debt plus off-balance-sheet deals.' },
  { step: '3. Bond Market', value: '49%', sub: 'IG bond share (Jun)', detail: 'Apollo highlights FactSet consensus showing negative big-tech free cash flow across 2026 to 2027, with AI issuers at 49% of YTD net investment-grade corporate bond supply (as of June 2026). Merrill Lynch notes top data-center developer bond yields jumped from under 5% to ~7%.' },
  { step: '4. Power Grid', value: '5 to 7 yrs', sub: 'Gas turbine wait time', detail: 'RBC Capital Markets flags 5 to 7 year wait times for gas power turbines. J.P. Morgan Wealth notes 50 of 51 local US ballot votes restricted data-center builds.' },
  { step: '5. Concentration', value: '80% of spend', sub: 'From 1% of firms', detail: 'J.P. Morgan Wealth (citing Ramp data) notes 80% of enterprise AI spending still comes from 1% of companies. RBC Wealth cites McKinsey surveys showing 37% report AI profit gains.' },
];

const SPLIT_VOICES: Record<string, string[]> = {
  'AI in Medicine & Pharma': ['Gene Munster', 'Andrew Pignanelli', 'IQVIA', 'BiopharmaTrend', 'Dan Robinson'],
  'Robotics & Physical AI': ['ABI Research', 'Talia Goldberg', 'Will Bitsky', 'Dan Robinson', 'Menlo Ventures'],
  'Jobs & Early-Career Hiring': ['Talia Goldberg', 'Stanford HAI', 'Dan Robinson'],
  'Crypto & Tokenized Markets': ['21Shares', 'CoinShares', 'Bitwise'],
  'Quantum & Lab Governance': ['IonQ', 'QuEra', 'Dan Robinson', 'Fujitsu', 'Quantum.Tech'],
};

function matchesVoice(itemName: string, itemSub: string, voices: string[]): boolean {
  const nl = itemName.toLowerCase();
  const sl = itemSub.toLowerCase();
  return voices.some((raw) => {
    const full = raw.toLowerCase();
    const base = full.split('(')[0].trim();
    const inner = full.includes('(') ? full.split('(')[1].split(')')[0].trim() : '';
    const candidates = [full, base, inner].filter((c) => c.length >= 4);
    return candidates.some((c) => nl.includes(c) || sl.includes(c));
  });
}

const THEME_LABELS: Record<string, string> = {
  'Startups, software, and venture': 'Startups & SaaS',
  'Security and cyber': 'Security & Cyber',
  'Agents and the future of work': 'AI Agents & Work',
  'AI models and labs': 'AI Models & Labs',
  'Compute, chips, and data centers': 'Chips & Data Centers',
  'Science, bio, robotics, and hardware': 'Robotics & Bio',
  'Markets, public companies, and crypto': 'Markets & Crypto',
  'Consumer, media, and commerce': 'Consumer & Media',
  'Policy, society, and geopolitics': 'Policy & Geopolitics',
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

export function Outlooks2027Hub({ data }: { data: Outlooks2027Dataset }) {
  const [compareMode, setCompareMode] = useState<CompareMode>('all');
  const [activeSection, setActiveSection] = useState<string>('#stances');

  const sectionItems = useMemo(
    () => [
      ['#stances', 'Overview', 'Institutional views & regions'],
      ['#targets', 'Targets & Rates', '2027 market, growth & rate targets'],
      ['#ai-spending', 'AI & Tech', 'AI spending, topics & sectors'],
      ['#calendar', 'Risks & Dates', 'Key 2027 dates & top risks'],
      ['#consensus', 'Debates', 'Common views & open debates'],
      ['#sources', `Sources (${data.institutions.length + data.xPredictions.predictions.length})`, `Sources (${data.institutions.length + data.xPredictions.predictions.length})`],
    ] as const,
    [data.institutions.length, data.xPredictions.predictions.length]
  );

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const ids = sectionItems.map(([href]) => href.slice(1));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [sectionItems]);

  // Summary interactive state
  const [selectedStance, setSelectedStance] = useState<{ dim: StanceDim; bucket: 'Positive' | 'Balanced' | 'Cautious' | 'NotStated' } | null>(null);
  const [metricChart, setMetricChart] = useState<MetricChartId>('sp500');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('ai');
  const [selectedScatterFirm, setSelectedScatterFirm] = useState<string>('Wells Fargo');
  const [selectedFunnelIdx, setSelectedFunnelIdx] = useState<number>(1);
  const [selectedCalIdx, setSelectedCalIdx] = useState<number>(3);
  const [showAiTable, setShowAiTable] = useState(false);

  // Compare state
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [regionFilter, setRegionFilter] = useState('All');
  const [macroFilter, setMacroFilter] = useState('All');
  const [matrixFilter, setMatrixFilter] = useState<'any' | 'gdp' | 'rates' | 'equities' | 'commodities' | 'ai'>('any');
  const [sortBy, setSortBy] = useState<'name' | 'sp500' | 'forecasts'>('name');
  const [expandedSlugs, setExpandedSlugs] = useState<Set<string>>(new Set());
  const [compareSlugs, setCompareSlugs] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  useEffect(() => {
    if (!showCompare) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowCompare(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCompare]);

  // Sources state
  const [pQuery, setPQuery] = useState('');
  const [pTheme, setPTheme] = useState('All');
  const [pKind, setPKind] = useState<'All' | 'Institutional' | 'Memos'>('All');
  const [voiceFilter, setVoiceFilter] = useState<{ label: string; voices: string[] } | null>(null);

  // Analysis state
  const [selectedPhrase, setSelectedPhrase] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [selectedSector, setSelectedSector] = useState<SectorBreakdown['id']>('ai');
  const [selectedSectorTopic, setSelectedSectorTopic] = useState<string | null>(null);
  const [topicViewTab, setTopicViewTab] = useState<'all' | 'tech' | 'macro'>('all');
  const [selectedThemeNode, setSelectedThemeNode] = useState<string>('Debt, deficits & credit');
  const [selectedRegion, setSelectedRegion] = useState<string>('US');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(data.institutions.map((i) => i.category))).sort()],
    [data.institutions]
  );

  const regions = useMemo(
    () => ['All', ...Array.from(new Set(data.institutions.map((i) => i.region))).sort()],
    [data.institutions]
  );

  const totalCount = data.institutions.length;
  const macroCounts = useMemo(() => {
    let pos = 0, bal = 0, caut = 0;
    for (const inst of data.institutions) {
      const b = stanceBucket(inst.stance.macro);
      if (b === 'Positive') pos++;
      else if (b === 'Balanced') bal++;
      else if (b === 'Cautious') caut++;
    }
    return { pos, bal, caut };
  }, [data.institutions]);

  const stanceConsensus = useMemo(() => {
    const dims: { key: StanceDim; label: string }[] = [
      { key: 'macro', label: 'Macro' },
      { key: 'equities', label: 'Equities' },
      { key: 'bonds', label: 'Bonds' },
      { key: 'ai', label: 'AI View' },
      { key: 'em', label: 'EM / Asia' },
      { key: 'gold', label: 'Gold' },
    ];
    return dims.map(({ key, label }) => {
      let positive = 0, balanced = 0, cautious = 0, unstated = 0;
      for (const inst of data.institutions) {
        const b = stanceBucket(inst.stance[key]);
        if (b === 'Positive') positive++;
        else if (b === 'Balanced') balanced++;
        else if (b === 'Cautious') cautious++;
        else unstated++;
      }
      return { key, label, Positive: positive, Balanced: balanced, Cautious: cautious, NotStated: unstated };
    });
  }, [data.institutions]);

  const stanceDrilldownFirms = useMemo(() => {
    if (!selectedStance) return [];
    return data.institutions.filter((i) => stanceBucket(i.stance[selectedStance.dim]) === selectedStance.bucket);
  }, [data.institutions, selectedStance]);

  const filteredInstitutions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data.institutions.filter((inst) => {
      if (categoryFilter !== 'All' && inst.category !== categoryFilter) return false;
      if (regionFilter !== 'All' && inst.region !== regionFilter) return false;
      if (compareMode === 'numbers') {
        const f = inst.forecasts;
        if (matrixFilter === 'gdp' && !(f.globalGdp || f.usGdp || f.euroGdp || f.chinaGdp || f.indiaGdp || f.japanGdp)) return false;
        if (matrixFilter === 'rates' && !(f.usInflation || f.fedRate || f.ecbRate || f.us10y)) return false;
        if (matrixFilter === 'equities' && !(f.sp500 || f.epsGrowth)) return false;
        if (matrixFilter === 'commodities' && !(f.gold || f.oil || f.fx)) return false;
        if (matrixFilter === 'ai' && !f.aiCapex) return false;
        if (matrixFilter === 'any' && countForecasts(inst) === 0) return false;
      }
      if (q) {
        const hay = [
          inst.name, inst.reportTitle, inst.headlineThesis, inst.region, inst.category,
          ...inst.keyCalls, ...inst.topRisks, ...inst.themes, inst.notableQuote ?? '',
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'sp500') {
        const av = parseSp500Num(a.forecasts.sp500) ?? -1;
        const bv = parseSp500Num(b.forecasts.sp500) ?? -1;
        if (av !== bv) return bv - av;
      } else if (sortBy === 'forecasts' || compareMode === 'numbers') {
        const diff = countForecasts(b) - countForecasts(a);
        if (diff !== 0) return diff;
      }
      return a.name.localeCompare(b.name);
    });
    return list;
  }, [data.institutions, query, categoryFilter, regionFilter, macroFilter, sortBy, compareMode, matrixFilter]);

  const topicShares = useMemo(
    () => computeTopicShares(data.institutions, data.xPredictions.predictions),
    [data.institutions, data.xPredictions.predictions]
  );
  const topicsByUrl = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const t of topicShares) {
      for (const s of t.sources) {
        const list = map.get(s.url) ?? [];
        list.push(t.topic);
        map.set(s.url, list);
      }
    }
    return map;
  }, [topicShares]);

  const unifiedSources = useMemo(() => {
    const instItems = data.institutions.map((inst) => ({
      key: `inst-${inst.slug}`,
      group: 'Institutional' as const,
      name: inst.name,
      sub: `${inst.category} · ${inst.region}`,
      kindLabel: inst.sourceType ? `Institutional · ${inst.sourceType}` : 'Institutional',
      text: inst.headlineThesis,
      tag: `${inst.stance.macro} macro`,
      topics: topicsByUrl.get(inst.url) ?? [],
      sourceTitle: inst.reportTitle,
      sourceUrl: inst.url,
      inst,
    }));
    const memoItems = data.xPredictions.predictions.map((p, idx) => ({
      key: `memo-${p.author}-${idx}`,
      group: 'Memos' as const,
      name: p.author,
      sub: p.affiliation,
      kindLabel: `${p.sourceKind} · ${p.date}`,
      text: p.text,
      tag: THEME_LABELS[p.theme] ?? p.theme,
      topics: topicsByUrl.get(p.sourceUrl) ?? [],
      sourceTitle: p.sourceTitle,
      sourceUrl: p.sourceUrl,
      inst: undefined,
    }));
    return [...instItems, ...memoItems];
  }, [data.institutions, data.xPredictions.predictions, topicsByUrl]);

  const filteredPrimary = useMemo(() => {
    const q = pQuery.trim().toLowerCase();
    const list = unifiedSources.filter((item) => {
      if (voiceFilter && !matchesVoice(item.name, item.sub, voiceFilter.voices)) return false;
      if (pKind !== 'All' && item.group !== pKind) return false;
      if (pTheme !== 'All' && !item.topics.includes(pTheme)) return false;
      if (pKind === 'Institutional' && item.inst) {
        if (categoryFilter !== 'All' && item.inst.category !== categoryFilter) return false;
        if (regionFilter !== 'All' && item.inst.region !== regionFilter) return false;
        if (macroFilter !== 'All' && item.inst.stance.macro !== macroFilter) return false;
      }
      if (q) {
        const extra = item.inst
          ? [...item.inst.keyCalls, ...item.inst.topRisks, ...item.inst.themes, item.inst.notableQuote ?? ''].join(' ')
          : '';
        const hay = `${item.name} ${item.sub} ${item.sourceTitle} ${item.tag} ${item.topics.join(' ')} ${item.text} ${extra}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (pKind === 'Institutional') {
      list.sort((a, b) => {
        if (!a.inst || !b.inst) return 0;
        if (sortBy === 'sp500') {
          const av = parseSp500Num(a.inst.forecasts.sp500) ?? -1;
          const bv = parseSp500Num(b.inst.forecasts.sp500) ?? -1;
          if (av !== bv) return bv - av;
        } else if (sortBy === 'forecasts') {
          const diff = countForecasts(b.inst) - countForecasts(a.inst);
          if (diff !== 0) return diff;
        }
        return a.name.localeCompare(b.name);
      });
    }
    return list;
  }, [unifiedSources, pQuery, pTheme, pKind, voiceFilter, categoryFilter, regionFilter, macroFilter, sortBy]);

  const comparedInstitutions = useMemo(
    () => compareSlugs.map((s) => data.institutions.find((i) => i.slug === s)).filter(Boolean) as InstitutionOutlook[],
    [compareSlugs, data.institutions]
  );

  const activeNode = TRANSMISSION_NODES.find((n) => n.id === selectedNodeId) ?? TRANSMISSION_NODES[0];
  const activeSeries = METRIC_SERIES[metricChart];

  const macroQuadrantPoints = useMemo(() => {
    const parseMid = (raw: string | null): number | null => {
      if (!raw) return null;
      const cleaned = raw.replace(/\([^)]*\)/g, '').trim();
      if (!cleaned || cleaned.includes('/')) return null;
      const rangeMatch = cleaned.match(/^~?\s*(\d+(?:\.\d+)?)\s*%?\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*%/i);
      if (rangeMatch) {
        return Math.round(((parseFloat(rangeMatch[1]) + parseFloat(rangeMatch[2])) / 2) * 1000) / 1000;
      }
      const singleMatch = cleaned.match(/^(?:~|<=|>=|<|>)?\s*(\d+(?:\.\d+)?)\s*%/);
      if (singleMatch) return parseFloat(singleMatch[1]);
      return null;
    };
    return data.institutions
      .map((inst) => {
        const gdp = parseMid(inst.forecasts.usGdp);
        const fed = parseMid(inst.forecasts.fedRate);
        if (gdp === null || fed === null || gdp < 0.5 || gdp > 4.0 || fed < 2.5 || fed > 6.0) return null;
        const quadrant =
          gdp >= 2.2 && fed >= 4.5
            ? 'Faster growth, higher rates'
            : gdp < 2.2 && fed >= 4.5
              ? 'Slower growth, higher rates'
              : gdp >= 2.2 && fed < 4.5
                ? 'Faster growth, lower rates'
                : 'Slower growth, lower rates';
        return {
          firm: inst.name,
          gdp,
          fed,
          gdpLabel: inst.forecasts.usGdp ?? `${gdp}%`,
          fedLabel: inst.forecasts.fedRate ?? `${fed}%`,
          quadrant,
          thesis: inst.headlineThesis,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [data.institutions]);
  const activeScatter = macroQuadrantPoints.find((p) => p.firm === selectedScatterFirm) ?? macroQuadrantPoints[0];

  const combinedCount = data.institutions.length + data.xPredictions.predictions.length;
  const ngramRows = useMemo(
    () => computeNgrams(data.institutions, data.xPredictions.predictions, 'all', 2, 15),
    [data.institutions, data.xPredictions.predictions]
  );
  const activeNgram = selectedPhrase ? ngramRows.find((r) => r.phrase === selectedPhrase) ?? null : null;

  const numericStats = useMemo(() => computeNumericStats(), []);
  const themeGraph = useMemo(
    () => computeThemeGraph(data.institutions, data.xPredictions.predictions, 8),
    [data.institutions, data.xPredictions.predictions]
  );
  const activeThemeNode = themeGraph.nodes.find((n) => n.id === selectedThemeNode) ?? themeGraph.nodes[0];
  const connectedThemeEdges = useMemo(
    () =>
      activeThemeNode
        ? themeGraph.edges
            .filter((e) => e.from === activeThemeNode.id || e.to === activeThemeNode.id)
            .sort((a, b) => b.count - a.count)
        : [],
    [themeGraph.edges, activeThemeNode]
  );
  const regionStances = useMemo(
    () => computeRegionStances(data.institutions),
    [data.institutions]
  );
  const activeRegionRow = regionStances.find((r) => r.region === selectedRegion) ?? regionStances[0];
  const trendGroups = useMemo(
    () => computeTechAndMacroTrends(data.institutions, data.xPredictions.predictions),
    [data.institutions, data.xPredictions.predictions]
  );
  const topicChartRows = useMemo(() => {
    if (topicViewTab === 'all') {
      return topicShares.map((t) => ({ name: t.topic, count: t.count, pct: t.pct, sources: t.sources }));
    }
    const list = topicViewTab === 'tech' ? trendGroups.tech : trendGroups.macro;
    return list.map((t) => ({ name: t.trend, count: t.docs, pct: t.pct, sources: t.sources }));
  }, [topicViewTab, topicShares, trendGroups]);
  const activeTopicRow = selectedTopic
    ? topicChartRows.find((t) => t.name === selectedTopic) ?? null
    : null;
  const sectorBreakdowns = useMemo(
    () => computeSectorBreakdowns(data.institutions, data.xPredictions.predictions),
    [data.institutions, data.xPredictions.predictions]
  );
  const activeSector = sectorBreakdowns.find((s) => s.id === selectedSector) ?? sectorBreakdowns[0];
  const activeSectorTopic = selectedSectorTopic
    ? activeSector?.topics.find((t) => t.topic === selectedSectorTopic) ?? null
    : null;
  const topRisks = useMemo(
    () => computeTopRisks(data.institutions),
    [data.institutions]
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

  function exportCsv() {
    const headers = [
      'Institution', 'Category', 'Region', 'Report Title', 'Source Type',
      'Macro', 'Equities', 'Bonds', 'AI', 'Gold', 'EM',
      'Global GDP', 'US GDP', 'Euro GDP', 'China GDP', 'India GDP', 'Japan GDP',
      'US Inflation', 'Fed Rate', 'ECB Rate', 'US 10Y', 'S&P 500', 'EPS Growth',
      'Gold Target', 'Oil', 'AI Capex', 'FX', 'Themes', 'Summary', 'URL',
    ];
    const rows = filteredInstitutions.map((i) =>
      [
        i.name, i.category, i.region, i.reportTitle, i.sourceType,
        i.stance.macro, i.stance.equities, i.stance.bonds, i.stance.ai, i.stance.gold, i.stance.em,
        i.forecasts.globalGdp, i.forecasts.usGdp, i.forecasts.euroGdp, i.forecasts.chinaGdp, i.forecasts.indiaGdp, i.forecasts.japanGdp,
        i.forecasts.usInflation, i.forecasts.fedRate, i.forecasts.ecbRate, i.forecasts.us10y, i.forecasts.sp500, i.forecasts.epsGrowth,
        i.forecasts.gold, i.forecasts.oil, i.forecasts.aiCapex, i.forecasts.fx,
        i.themes.join('; '), i.headlineThesis, i.url,
      ].map(csvEscape).join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `veda-2027-outlooks-${filteredInstitutions.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const hasFilters = Boolean(
    query ||
    categoryFilter !== 'All' ||
    regionFilter !== 'All' ||
    (compareMode === 'numbers' && matrixFilter !== 'any')
  );

  const hasSourceFilters = Boolean(
    pQuery ||
    pTheme !== 'All' ||
    pKind !== 'All' ||
    voiceFilter ||
    categoryFilter !== 'All' ||
    regionFilter !== 'All' ||
    macroFilter !== 'All' ||
    sortBy !== 'name'
  );

  function filterSourcesByVoices(label: string, voices: string[]) {
    setCompareMode('all');
    setPKind('All');
    setPTheme('All');
    setPQuery('');
    resetCompareFilters();
    setVoiceFilter({ label, voices });
    document.getElementById('sources')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  const numericCount = useMemo(
    () => data.institutions.filter((i) => countForecasts(i) > 0).length,
    [data.institutions]
  );

  function resetCompareFilters() {
    setQuery('');
    setCategoryFilter('All');
    setRegionFilter('All');
    setMacroFilter('All');
    setMatrixFilter('any');
  }

  return (
    <div className="w-full pb-16">
      {/* Sticky section view-tab bar */}
      <nav
        aria-label="2027 Outlooks sections"
        className="sticky top-0 z-20 mb-10 flex items-center gap-1 overflow-x-auto border-b border-border bg-background/95 pt-1 backdrop-blur-sm lg:justify-between"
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
              <span className="inline-block rounded-[4px] px-2 py-1.5 transition-colors group-hover:bg-muted/70">
                {label}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Notion-style floating edge TOC lines (expands on hover on xl screens) */}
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
        {/* Views */}
        <section id="stances" className="scroll-mt-20 space-y-5">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Institutional views</h2>
            <p className="text-muted-foreground">
              Out of {totalCount} institutional reports, {macroCounts.pos} have a constructive or bullish macro view,
              {' '}{macroCounts.caut} are cautious, and {macroCounts.bal} are neutral. None make a US recession their base case.
            </p>
            <FigureCard>
              <div className="mb-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground sm:flex sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-1.5">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_1 }} /> Positive / Overweight</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_2 }} /> Selective / Neutral</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_4 }} /> Cautious / Underweight</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: TRACK_BG, border: `1px solid ${GRID_STROKE}` }} /> Not stated</span>
              </div>
              <div className="h-[168px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stanceConsensus} layout="vertical" margin={{ top: 0, right: 16, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis type="number" domain={[0, totalCount]} tick={{ fontSize: 11, fill: INK_3 }} />
                    <YAxis type="category" dataKey="label" width={76} tick={{ fontSize: 12, fill: INK_1 }} interval={0} />
                    <Tooltip contentStyle={{ fontSize: 12, borderColor: GRID_STROKE, borderRadius: 6 }} />
                    <Bar dataKey="Positive" stackId="s" barSize={16} fill={INK_1} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Positive' })} />
                    <Bar dataKey="Balanced" name="Selective / Neutral" stackId="s" barSize={16} fill={INK_2} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Balanced' })} />
                    <Bar dataKey="Cautious" stackId="s" barSize={16} fill={INK_4} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Cautious' })} />
                    <Bar dataKey="NotStated" name="Not stated" stackId="s" barSize={16} fill={TRACK_BG} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'NotStated' })} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {selectedStance && (
                <div className="mt-3 border-t border-border pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {selectedStance.dim.toUpperCase()} / {selectedStance.bucket === 'NotStated' ? 'Not stated' : selectedStance.bucket} ({stanceDrilldownFirms.length})
                    </span>
                    <button type="button" onClick={() => setSelectedStance(null)} className="text-muted-foreground hover:text-foreground hover:underline">Close</button>
                  </div>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{stanceDrilldownFirms.map((f) => f.name).join(', ')}</p>
                </div>
              )}
            </FigureCard>
          </section>

        <section id="targets" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">2027 market and growth targets</h2>
            <FigureCard
              title={activeSeries.title}
              note={activeSeries.note}
              rightSlot={
                <div className="flex flex-wrap gap-1">
                  {(Object.keys(METRIC_SERIES) as MetricChartId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMetricChart(id)}
                      className={cn(
                        'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                        metricChart === id
                          ? 'bg-muted font-semibold text-foreground'
                          : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      )}
                    >
                      {METRIC_SERIES[id].label}
                    </button>
                  ))}
                </div>
              }
            >
              {/* Mobile: full-width stacked bars with zero horizontal scroll */}
              <div className="space-y-2.5 sm:hidden">
                {activeSeries.rows.map((r, idx) => {
                  const [dMin, dMax] = activeSeries.domain;
                  const pct = Math.max(4, Math.min(100, ((r.value - dMin) / (dMax - dMin)) * 100));
                  const isLast = idx === activeSeries.rows.length - 1;
                  return (
                    <div key={r.firm} className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium text-foreground">{r.firm}</span>
                        <span className="tabular-nums text-muted-foreground">{r.label}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: isLast ? INK_1 : INK_2 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              {/* Desktop/Tablet: horizontal bar chart */}
              <div className="hidden sm:block overflow-x-auto">
                <div className="h-[456px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeSeries.rows} layout="vertical" margin={{ top: 0, right: 118, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis type="number" domain={activeSeries.domain} tick={{ fontSize: 11, fill: INK_3 }} />
                    <YAxis type="category" dataKey="firm" width={172} tick={{ fontSize: 11, fill: INK_1 }} interval={0} />
                    <Tooltip formatter={(v: number) => [activeSeries.unit(v), activeSeries.label]} contentStyle={{ fontSize: 12, borderColor: GRID_STROKE, borderRadius: 6 }} />
                    <Bar dataKey="value" barSize={13} isAnimationActive={false}>
                      {activeSeries.rows.map((r, idx) => (
                        <Cell key={r.firm} fill={idx === activeSeries.rows.length - 1 ? INK_1 : INK_2} />
                      ))}
                      <LabelList dataKey="label" position="right" style={{ fontSize: 11, fill: INK_1 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
            </FigureCard>

            {/* Mobile: regional stacked cards */}
            <div className="divide-y divide-border rounded-lg border border-border text-xs sm:hidden">
              {data.regionalConsensus.map((row) => (
                <div key={row.region} className="space-y-1 p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-foreground">{row.region}</span>
                    <span className="tabular-nums font-medium text-foreground">{row.gdpRange} GDP</span>
                  </div>
                  <p className="text-muted-foreground"><strong className="font-medium text-foreground">Inflation:</strong> {row.inflation}</p>
                  <p className="text-muted-foreground"><strong className="font-medium text-foreground">Central Bank:</strong> {row.policy}</p>
                </div>
              ))}
            </div>
            {/* Desktop/Tablet: regional table */}
            <div className="hidden sm:block overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Region</th>
                    <th className="px-3 py-2 font-semibold">2027 GDP</th>
                    <th className="px-3 py-2 font-semibold">Inflation</th>
                    <th className="px-3 py-2 font-semibold">Central Bank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.regionalConsensus.map((row) => (
                    <tr key={row.region}>
                      <td className="px-3 py-2 font-semibold text-foreground whitespace-nowrap">{row.region}</td>
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{row.gdpRange}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.inflation}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.policy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

        <section id="rates" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Fed rate and growth split</h2>
            <p className="text-muted-foreground">
              Year-end 2027 US Fed rate calls span 4.00% to 5.00% against US GDP forecasts from 1.6% to 3.0%.
            </p>
          </div>
            <FigureCard
              title={`US GDP vs. year-end 2027 Fed rate (${macroQuadrantPoints.length})`}
              note="Dashed lines mark 2.2% US GDP and 4.50% Fed rate."
            >
              <div className="mb-2 grid grid-cols-1 gap-x-3 gap-y-1 text-[11px] text-muted-foreground sm:grid-cols-2 lg:grid-cols-4">
                <span><strong className="text-foreground">Top-left:</strong> Slower growth, higher rates</span>
                <span><strong className="text-foreground">Top-right:</strong> Faster growth, higher rates</span>
                <span><strong className="text-foreground">Bottom-left:</strong> Slower growth, lower rates</span>
                <span><strong className="text-foreground">Bottom-right:</strong> Faster growth, lower rates</span>
              </div>
              <div className="h-[290px] w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 18, right: 18, left: 0, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis
                      type="number"
                      dataKey="gdp"
                      name="US GDP"
                      domain={[1.4, 3.2]}
                      ticks={[1.6, 2.0, 2.4, 2.8, 3.2]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      label={{ value: '2027 US real GDP (%)', position: 'insideBottom', offset: -10, fontSize: 11, fill: INK_3 }}
                    />
                    <YAxis
                      type="number"
                      dataKey="fed"
                      name="Fed rate"
                      domain={[3.8, 5.1]}
                      tickFormatter={(v) => `${Number(v).toFixed(2)}%`}
                      tick={{ fontSize: 11, fill: INK_3 }}
                      width={56}
                      label={{ value: 'Fed rate (%)', angle: -90, position: 'insideLeft', offset: -4, fontSize: 10.5, fill: INK_3 }}
                    />
                    <ReferenceLine x={2.2} stroke="#a1a1aa" strokeDasharray="4 3" />
                    <ReferenceLine y={4.5} stroke="#a1a1aa" strokeDasharray="4 3" />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof macroQuadrantPoints)[number];
                        return (
                          <div className="rounded-md border border-border bg-background px-2.5 py-1.5 text-xs">
                            <p className="font-semibold text-foreground">{p.firm}</p>
                            <p className="text-muted-foreground">US GDP: {p.gdpLabel} · Fed: {p.fedLabel}</p>
                            <p className="text-[11px] text-muted-foreground">{p.quadrant}</p>
                          </div>
                        );
                      }}
                    />
                    <Scatter
                      data={macroQuadrantPoints}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(d) => {
                        if (d?.firm) setSelectedScatterFirm(String(d.firm));
                      }}
                    >
                      {macroQuadrantPoints.map((p) => (
                        <Cell
                          key={p.firm}
                          fill={p.firm === activeScatter?.firm ? INK_1 : INK_3}
                        />
                      ))}
                      <LabelList
                        dataKey="firm"
                        content={(props) => {
                          const x = Number(props.x ?? 0);
                          const y = Number(props.y ?? 0);
                          const val = String(props.value ?? '');
                          const shortNames: Record<string, string> = {
                            'Standard Chartered': 'Std Chartered',
                            'Federal Reserve (FOMC)': 'Fed (FOMC)',
                            'CIBC Economics': 'CIBC',
                            'Barclays Private Bank': 'Barclays PB',
                            'Deutsche Bank Private Bank': 'DB PB',
                            'Franklin Templeton': 'Franklin T.',
                            'Danske Bank': 'Danske',
                            'Merrill Lynch': 'Merrill',
                          };
                          const label = shortNames[val] ?? val;
                          const placements: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
                            Allianz: { dx: -5, dy: -9, anchor: 'end' },
                            'Barclays Private Bank': { dx: -7, dy: 3, anchor: 'end' },
                            'Wells Fargo': { dx: 0, dy: -9, anchor: 'middle' },
                            'Federal Reserve (FOMC)': { dx: -6, dy: -10, anchor: 'end' },
                            'Danske Bank': { dx: 7, dy: 3, anchor: 'start' },
                            'Franklin Templeton': { dx: 0, dy: 16, anchor: 'middle' },
                            'CIBC Economics': { dx: -7, dy: 3, anchor: 'end' },
                            'Standard Chartered': { dx: 0, dy: 16, anchor: 'middle' },
                            'Deutsche Bank Private Bank': { dx: 0, dy: -9, anchor: 'middle' },
                            UBS: { dx: 6, dy: -9, anchor: 'start' },
                            'Merrill Lynch': { dx: 7, dy: 3, anchor: 'start' },
                            ING: { dx: 0, dy: 17, anchor: 'middle' },
                            Vanguard: { dx: 0, dy: -9, anchor: 'middle' },
                          };
                          const { dx, dy, anchor } = placements[val] ?? { dx: 0, dy: -9, anchor: 'middle' };
                          return (
                            <text
                              x={x + dx}
                              y={y + dy}
                              textAnchor={anchor}
                              fontSize={10.5}
                              fill={INK_1}
                              fontFamily="system-ui, sans-serif"
                            >
                              {label}
                            </text>
                          );
                        }}
                      />
                    </Scatter>
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              {activeScatter && (
                <p className="mt-2.5 min-h-[40px] border-t border-border pt-2.5 text-xs leading-relaxed">
                  <strong>{activeScatter.firm} ({activeScatter.gdpLabel} GDP, {activeScatter.fedLabel} Fed · {activeScatter.quadrant}):</strong>{' '}
                  <span className="text-muted-foreground">{activeScatter.thesis}</span>
                </p>
              )}
            </FigureCard>

            {/* Mobile: Fed camp stacked cards */}
            <div className="divide-y divide-border rounded-[4px] border border-border text-xs sm:hidden">
              {data.centralBankSplit.map((row) => (
                <div key={row.camp} className="space-y-1 p-3">
                  <p className="font-semibold text-foreground">{row.camp}</p>
                  <p className="text-muted-foreground"><strong className="font-medium text-foreground">Institutions:</strong> {row.firms}</p>
                  <p className="text-muted-foreground"><strong className="font-medium text-foreground">2027 path:</strong> {row.call}</p>
                </div>
              ))}
            </div>
            {/* Desktop/Tablet: Fed camp table */}
            <div className="hidden sm:block overflow-x-auto rounded-[4px] border border-border">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Camp</th>
                    <th className="px-3 py-2 font-semibold">Institutions</th>
                    <th className="px-3 py-2 font-semibold">2027 rate path</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {data.centralBankSplit.map((row) => (
                    <tr key={row.camp}>
                      <td className="px-3 py-2.5 font-semibold text-foreground whitespace-nowrap align-top">{row.camp}</td>
                      <td className="px-3 py-2.5 text-muted-foreground align-top">{row.firms}</td>
                      <td className="px-3 py-2.5 text-muted-foreground align-top">{row.call}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <FigureCard
              title="How energy, rates, and AI spending connect"
            >
              {/* Mobile: compact 2-col interactive SVG diagram */}
              <div className="w-full sm:hidden">
                <svg
                  viewBox="0 0 335 298"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="2027 macro, credit, and AI transmission diagram"
                >
                  <defs>
                    <marker id="arr-dim-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d8" />
                    </marker>
                    <marker id="arr-active-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={INK_1} />
                    </marker>
                  </defs>
                  {(() => {
                    const mPos: Record<string, { x: number; y: number; w: number; h: number }> = {
                      oil: { x: 4, y: 6, w: 152, h: 52 },
                      inflation: { x: 179, y: 6, w: 152, h: 52 },
                      cb: { x: 4, y: 80, w: 152, h: 52 },
                      yields: { x: 179, y: 80, w: 152, h: 52 },
                      ai: { x: 4, y: 154, w: 152, h: 52 },
                      equities: { x: 179, y: 154, w: 152, h: 52 },
                      cyber: { x: 79, y: 228, w: 177, h: 52 },
                    };
                    const mEdges = [
                      { from: 'oil', to: 'inflation', x1: 156, y1: 32, x2: 177, y2: 32, dashed: false },
                      { from: 'oil', to: 'ai', x1: 22, y1: 58, x2: 22, y2: 152, dashed: true },
                      { from: 'inflation', to: 'cb', x1: 215, y1: 58, x2: 120, y2: 78, dashed: false },
                      { from: 'cb', to: 'yields', x1: 156, y1: 106, x2: 177, y2: 106, dashed: false },
                      { from: 'cb', to: 'equities', x1: 120, y1: 132, x2: 215, y2: 152, dashed: false },
                      { from: 'yields', to: 'ai', x1: 215, y1: 132, x2: 120, y2: 152, dashed: true },
                      { from: 'yields', to: 'equities', x1: 255, y1: 132, x2: 255, y2: 152, dashed: true },
                      { from: 'ai', to: 'equities', x1: 156, y1: 180, x2: 177, y2: 180, dashed: false },
                      { from: 'equities', to: 'cyber', x1: 245, y1: 206, x2: 210, y2: 226, dashed: true },
                      { from: 'ai', to: 'cyber', x1: 90, y1: 206, x2: 125, y2: 226, dashed: false },
                    ] as const;
                    return (
                      <>
                        {mEdges.map((edge) => {
                          const isHot = edge.from === selectedNodeId || edge.to === selectedNodeId;
                          return (
                            <line
                              key={`${edge.from}-${edge.to}`}
                              x1={edge.x1}
                              y1={edge.y1}
                              x2={edge.x2}
                              y2={edge.y2}
                              stroke={isHot ? INK_1 : GRID_STROKE}
                              strokeWidth={isHot ? 1.6 : 1.1}
                              strokeDasharray={edge.dashed ? '4 3' : undefined}
                              markerEnd={isHot ? 'url(#arr-active-m)' : 'url(#arr-dim-m)'}
                            />
                          );
                        })}
                        {TRANSMISSION_NODES.map((node) => {
                          const p = mPos[node.id];
                          const active = node.id === selectedNodeId;
                          return (
                            <g
                              key={node.id}
                              onClick={() => setSelectedNodeId(node.id)}
                              className="cursor-pointer"
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedNodeId(node.id); } }}
                            >
                              <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="6" fill={active ? TRACK_BG : '#ffffff'} stroke={active ? INK_1 : GRID_STROKE} strokeWidth={active ? 1.5 : 1} />
                              <text x={p.x + 10} y={p.y + 21} fontSize="11" fontWeight="600" fill={INK_1} fontFamily="system-ui, sans-serif">{node.label}</text>
                              <text x={p.x + 10} y={p.y + 38} fontSize="9.5" fill={active ? INK_1 : INK_3} fontWeight={active ? '600' : '400'} fontFamily="system-ui, sans-serif">{node.sub}</text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>
              {/* Desktop/Tablet: SVG transmission diagram */}
              <div className="hidden sm:block w-full">
                <svg
                  width="760"
                  height="208"
                  viewBox="0 0 760 208"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="2027 macro, credit, and AI transmission diagram"
                >
                  <defs>
                    <marker id="arr-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d8" />
                    </marker>
                    <marker id="arr-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={INK_1} />
                    </marker>
                  </defs>
                  {([
                    { from: 'oil', to: 'inflation', x1: 181, y1: 40, x2: 197, y2: 40, dashed: false },
                    { from: 'oil', to: 'ai', x1: 95, y1: 68, x2: 135, y2: 120, dashed: true },
                    { from: 'inflation', to: 'cb', x1: 371, y1: 40, x2: 387, y2: 40, dashed: false },
                    { from: 'cb', to: 'yields', x1: 561, y1: 40, x2: 577, y2: 40, dashed: false },
                    { from: 'cb', to: 'equities', x1: 465, y1: 68, x2: 395, y2: 120, dashed: false },
                    { from: 'yields', to: 'ai', x1: 635, y1: 68, x2: 253, y2: 132, dashed: true },
                    { from: 'yields', to: 'equities', x1: 665, y1: 68, x2: 435, y2: 120, dashed: true },
                    { from: 'ai', to: 'equities', x1: 251, y1: 151, x2: 285, y2: 151, dashed: false },
                    { from: 'equities', to: 'cyber', x1: 473, y1: 151, x2: 507, y2: 151, dashed: true },
                  ] as const).map((edge) => {
                    const isHot = edge.from === selectedNodeId || edge.to === selectedNodeId;
                    return (
                      <line
                        key={`${edge.from}-${edge.to}`}
                        x1={edge.x1}
                        y1={edge.y1}
                        x2={edge.x2}
                        y2={edge.y2}
                        stroke={isHot ? INK_1 : GRID_STROKE}
                        strokeWidth={isHot ? 1.8 : 1.2}
                        strokeDasharray={edge.dashed ? '4 3' : undefined}
                        markerEnd={isHot ? 'url(#arr-active)' : 'url(#arr-dim)'}
                      />
                    );
                  })}
                  {(() => {
                    const isHot = selectedNodeId === 'ai' || selectedNodeId === 'cyber';
                    return (
                      <path
                        d="M 158 180 Q 380 206 602 182"
                        fill="none"
                        stroke={isHot ? INK_1 : GRID_STROKE}
                        strokeWidth={isHot ? 1.8 : 1.2}
                        markerEnd={isHot ? 'url(#arr-active)' : 'url(#arr-dim)'}
                      />
                    );
                  })()}
                  {TRANSMISSION_NODES.map((node) => {
                    const active = node.id === selectedNodeId;
                    return (
                      <g
                        key={node.id}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer focus:outline-none focus-visible:[&>rect]:stroke-[#18181b] focus-visible:[&>rect]:stroke-[2]"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedNodeId(node.id); } }}
                      >
                        <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="6" fill={active ? TRACK_BG : '#ffffff'} stroke={active ? INK_1 : GRID_STROKE} strokeWidth={active ? 1.5 : 1} />
                        <text x={node.x + 12} y={node.y + 24} fontSize="12" fontWeight="600" fill={INK_1} fontFamily="system-ui, sans-serif">{node.label}</text>
                        <text x={node.x + 12} y={node.y + 42} fontSize="11" fill={active ? INK_1 : INK_3} fontWeight={active ? '600' : '400'} fontFamily="system-ui, sans-serif">{node.sub}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <p className="mt-2.5 min-h-[64px] border-t border-border pt-2.5 text-xs leading-relaxed">
                <strong>{activeNode.label}:</strong>{' '}
                <span className="text-muted-foreground">{activeNode.summary}</span>{' '}
                <span className="mt-1 block text-[11px] text-muted-foreground">Cited by: {activeNode.firms.join(', ')}</span>
              </p>
            </FigureCard>
          </section>

        <section id="ai-spending" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">AI spending and debt</h2>
            <FigureCard
              title="From AI spending to returns"
            >
              {/* Mobile: 5-step interactive SVG flow */}
              <div className="w-full sm:hidden">
                <svg
                  viewBox="0 0 335 204"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="Five steps from AI spending to payback"
                >
                  <defs>
                    <marker id="arr-flow-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d8" />
                    </marker>
                    <marker id="arr-flow-active-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={INK_1} />
                    </marker>
                  </defs>
                  {(() => {
                    const fPos = [
                      { x: 4, y: 6, w: 152, h: 52 },
                      { x: 179, y: 6, w: 152, h: 52 },
                      { x: 4, y: 76, w: 152, h: 52 },
                      { x: 179, y: 76, w: 152, h: 52 },
                      { x: 84, y: 146, w: 167, h: 52 },
                    ];
                    const fEdges = [
                      { idx: 0, x1: 156, y1: 32, x2: 177, y2: 32 },
                      { idx: 1, x1: 215, y1: 58, x2: 120, y2: 74 },
                      { idx: 2, x1: 156, y1: 102, x2: 177, y2: 102 },
                      { idx: 3, x1: 235, y1: 128, x2: 195, y2: 144 },
                    ];
                    return (
                      <>
                        {fEdges.map((e) => {
                          const isHot = e.idx === selectedFunnelIdx || e.idx + 1 === selectedFunnelIdx;
                          return (
                            <line
                              key={`f-edge-${e.idx}`}
                              x1={e.x1}
                              y1={e.y1}
                              x2={e.x2}
                              y2={e.y2}
                              stroke={isHot ? INK_1 : GRID_STROKE}
                              strokeWidth={isHot ? 1.6 : 1.1}
                              markerEnd={isHot ? 'url(#arr-flow-active-m)' : 'url(#arr-flow-m)'}
                            />
                          );
                        })}
                        {AI_FUNNEL_STAGES.map((st, idx) => {
                          const p = fPos[idx];
                          const active = idx === selectedFunnelIdx;
                          return (
                            <g
                              key={st.step}
                              onClick={() => setSelectedFunnelIdx(idx)}
                              className="cursor-pointer"
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFunnelIdx(idx); } }}
                            >
                              <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="6" fill={active ? TRACK_BG : '#ffffff'} stroke={active ? INK_1 : GRID_STROKE} strokeWidth={active ? 1.5 : 1} />
                              <text x={p.x + 10} y={p.y + 16} fontSize="9.5" fill={INK_3} fontFamily="system-ui, sans-serif">{st.step}</text>
                              <text x={p.x + 10} y={p.y + 32} fontSize="12.5" fontWeight="700" fill={INK_1} fontFamily="system-ui, sans-serif">{st.value}</text>
                              <text x={p.x + 10} y={p.y + 45} fontSize="9.5" fill={INK_3} fontFamily="system-ui, sans-serif">{st.sub}</text>
                            </g>
                          );
                        })}
                      </>
                    );
                  })()}
                </svg>
              </div>
              {/* Desktop/Tablet: 5-step SVG flow */}
              <div className="hidden sm:block w-full">
                <svg
                  width="760"
                  height="82"
                  viewBox="0 0 760 82"
                  className="block h-auto w-full"
                  role="img"
                  aria-label="Five steps from AI spending to payback"
                >
                  <defs>
                    <marker id="arr-flow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d8" />
                    </marker>
                    <marker id="arr-flow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill={INK_1} />
                    </marker>
                  </defs>
                  {AI_FUNNEL_STAGES.slice(0, -1).map((st, idx) => {
                    const x = 5 + idx * 153;
                    const isHot = idx === selectedFunnelIdx || idx + 1 === selectedFunnelIdx;
                    return (
                      <line
                        key={`edge-${st.step}`}
                        x1={x + 138}
                        y1="41"
                        x2={x + 151}
                        y2="41"
                        stroke={isHot ? INK_1 : GRID_STROKE}
                        strokeWidth={isHot ? 1.8 : 1.2}
                        markerEnd={isHot ? 'url(#arr-flow-active)' : 'url(#arr-flow)'}
                      />
                    );
                  })}
                  {AI_FUNNEL_STAGES.map((st, idx) => {
                    const active = idx === selectedFunnelIdx;
                    const x = 5 + idx * 153;
                    return (
                      <g
                        key={st.step}
                        onClick={() => setSelectedFunnelIdx(idx)}
                        className="cursor-pointer focus:outline-none focus-visible:[&>rect]:stroke-[#18181b] focus-visible:[&>rect]:stroke-[2]"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFunnelIdx(idx); } }}
                      >
                        <rect
                          x={x}
                          y="7"
                          width="138"
                          height="68"
                          rx="6"
                          fill={active ? TRACK_BG : '#ffffff'}
                          stroke={active ? INK_1 : GRID_STROKE}
                          strokeWidth={active ? 1.5 : 1}
                        />
                        <text x={x + 12} y="25" fontSize="10" fill={INK_3} fontFamily="system-ui, sans-serif">{st.step}</text>
                        <text x={x + 12} y="46" fontSize="14" fontWeight="700" fill={INK_1} fontFamily="system-ui, sans-serif">{st.value}</text>
                        <text x={x + 12} y="63" fontSize="10.5" fill={INK_3} fontFamily="system-ui, sans-serif">{st.sub}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <p className="mt-2.5 min-h-[48px] border-t border-border pt-2.5 text-xs leading-relaxed">
                <strong>{AI_FUNNEL_STAGES[selectedFunnelIdx].step}:</strong>{' '}
                <span className="text-muted-foreground">{AI_FUNNEL_STAGES[selectedFunnelIdx].detail}</span>
              </p>
              <button
                type="button"
                onClick={() => setShowAiTable((v) => !v)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-2"
              >
                {showAiTable ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {showAiTable ? 'Hide table' : 'Show full table'}
              </button>
              {showAiTable && (
                <>
                  <div className="mt-3 divide-y divide-border rounded-lg border border-border text-xs sm:hidden">
                    {data.aiCreditLedger.map((row) => (
                      <div key={`${row.institution}-${row.metric}`} className="space-y-1 p-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-semibold text-foreground">{row.institution}</span>
                          <span className="font-medium tabular-nums text-foreground">{row.figure}</span>
                        </div>
                        <p className="text-muted-foreground">{row.metric}</p>
                        <p className="text-[11px] text-muted-foreground">{row.note}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 hidden sm:block overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Institution</th>
                        <th className="px-3 py-2 font-semibold">Metric</th>
                        <th className="px-3 py-2 font-semibold">Figure</th>
                        <th className="px-3 py-2 font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {data.aiCreditLedger.map((row) => (
                        <tr key={`${row.institution}-${row.metric}`}>
                          <td className="px-3 py-2 font-semibold text-foreground whitespace-nowrap align-top">{row.institution}</td>
                          <td className="px-3 py-2 text-muted-foreground align-top">{row.metric}</td>
                          <td className="px-3 py-2 font-medium text-foreground tabular-nums align-top">{row.figure}</td>
                          <td className="px-3 py-2 text-muted-foreground align-top">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                </>
              )}
            </FigureCard>
          </section>

        <section id="calendar" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Key 2027 dates</h2>
            <FigureCard>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {data.calendar2027.map((c, idx) => {
                  const active = idx === selectedCalIdx;
                  return (
                    <button
                      key={c.window}
                      type="button"
                      onClick={() => setSelectedCalIdx(idx)}
                      className={cn(
                        'border-t-2 pt-1.5 text-left transition-colors',
                        active ? 'border-foreground' : 'border-border hover:border-foreground/40'
                      )}
                    >
                      <p className="text-[11px] tabular-nums text-muted-foreground">{c.window}</p>
                      <p className="mt-0.5 text-xs font-semibold leading-snug text-foreground">{c.event}</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 min-h-[44px] border-t border-border pt-2.5 text-xs leading-relaxed">
                <strong>{data.calendar2027[selectedCalIdx].window}: {data.calendar2027[selectedCalIdx].event}.</strong>{' '}
                <span className="text-muted-foreground">{data.calendar2027[selectedCalIdx].whyItMatters}</span>
              </p>
            </FigureCard>
        </section>

        {/* Top 2027 downside risks */}
        <section id="risks" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Top 2027 risks</h2>
            <p className="text-muted-foreground">
              Share of the {totalCount} institutional reports citing each downside risk.
            </p>
          </div>
          <div className="divide-y divide-border/60 border-y border-border">
            {topRisks.map((r) => {
              const active = voiceFilter?.label === r.risk;
              return (
                <button
                  key={r.risk}
                  type="button"
                  onClick={() => filterSourcesByVoices(r.risk, r.firms)}
                  className={cn(
                    'flex w-full items-center justify-between gap-4 py-3 text-left text-xs transition-colors',
                    active ? 'bg-muted/40 px-3 -mx-3 rounded-[4px]' : 'hover:bg-muted/30'
                  )}
                >
                  <span className="font-medium text-foreground">{r.risk}</span>
                  <div className="flex shrink-0 items-center gap-4">
                    <span className="tabular-nums text-muted-foreground">
                      {r.count}/{totalCount} ({r.pct}%)
                    </span>
                    <span className="font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground">
                      See sources
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Most repeated phrases */}
        <section id="phrases" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Most repeated phrases</h2>
            <FigureCard title={`Sources mentioning each phrase (out of ${combinedCount})`}>
              {/* Mobile: full-width stacked bars with zero horizontal scroll */}
              <div className="space-y-2.5 sm:hidden">
                {ngramRows.length > 0 ? (
                  (() => {
                    const maxDocs = Math.max(...ngramRows.map((x) => x.docs), 1);
                    return ngramRows.map((r) => {
                      const active = selectedPhrase === r.phrase;
                      return (
                        <button
                          key={r.phrase}
                          type="button"
                          onClick={() => setSelectedPhrase(active ? null : r.phrase)}
                          className="block w-full space-y-1 text-left"
                        >
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className={cn('font-medium', active ? 'text-foreground underline underline-offset-2' : 'text-foreground')}>
                              {r.phrase}
                            </span>
                            <span className="shrink-0 tabular-nums text-muted-foreground">{r.docs}</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${(r.docs / maxDocs) * 100}%`, backgroundColor: active ? INK_1 : INK_2 }}
                            />
                          </div>
                        </button>
                      );
                    });
                  })()
                ) : (
                  <p className="py-8 text-center text-xs text-muted-foreground">No repeated phrases meet the minimum threshold for this filter.</p>
                )}
              </div>
              {/* Desktop/Tablet */}
              <div className="hidden sm:block overflow-x-auto">
                <div className="h-[315px] w-full min-w-[540px]">
                  {ngramRows.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ngramRows} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: INK_3 }} />
                      <YAxis type="category" dataKey="phrase" width={248} tick={{ fontSize: 11, fill: INK_1 }} interval={0} />
                      <Tooltip
                        formatter={(v: number, _n, props) => [`${v} sources (${props.payload.mentions} total mentions)`, 'Document count']}
                        contentStyle={{ fontSize: 12, borderColor: GRID_STROKE, borderRadius: 6 }}
                      />
                      <Bar
                        dataKey="docs"
                        barSize={13}
                        isAnimationActive={false}
                        className="cursor-pointer"
                        onClick={(d) => setSelectedPhrase(selectedPhrase === d.phrase ? null : String(d.phrase))}
                      >
                        {ngramRows.map((r) => (
                          <Cell key={r.phrase} fill={selectedPhrase === r.phrase ? INK_1 : INK_2} />
                        ))}
                        <LabelList dataKey="docs" position="right" style={{ fontSize: 11, fill: INK_1 }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="py-12 text-center text-xs text-muted-foreground">No repeated phrases meet the minimum threshold for this filter.</p>
                )}
                </div>
              </div>
              {activeNgram && (
                <div className="mt-2.5 border-t border-border pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      &ldquo;{activeNgram.phrase}&rdquo; ({activeNgram.docs} sources, {activeNgram.mentions} mentions)
                    </span>
                    <button type="button" onClick={() => setSelectedPhrase(null)} className="text-muted-foreground hover:text-foreground hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeNgram.sources.slice(0, 24).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
                        {s.name}
                      </a>
                    ))}
                    {activeNgram.sources.length > 24 && <span>+{activeNgram.sources.length - 24} more</span>}
                  </div>
                </div>
              )}
            </FigureCard>
          </section>

          {/* Most discussed topics across all outlooks */}
        <section id="topics" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Most discussed topics</h2>
            <FigureCard
              title={
                topicViewTab === 'all'
                  ? `All topics (${topicShares.length}) · % of ${combinedCount} outlooks`
                  : topicViewTab === 'tech'
                    ? `Technology topics (${trendGroups.tech.length}) · % of ${combinedCount} outlooks`
                    : `Macro & market topics (${trendGroups.macro.length}) · % of ${combinedCount} outlooks`
              }
              rightSlot={
                <div className="flex flex-wrap gap-1">
                  {([
                    ['all', `All (${topicShares.length})`],
                    ['tech', `Technology (${trendGroups.tech.length})`],
                    ['macro', `Macro & markets (${trendGroups.macro.length})`],
                  ] as const).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTopicViewTab(id);
                        setSelectedTopic(null);
                      }}
                      className={cn(
                        'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                        topicViewTab === id
                          ? 'bg-muted font-semibold text-foreground'
                          : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              {/* Mobile: full-width stacked bars with zero horizontal scroll */}
              <div className="space-y-2.5 sm:hidden">
                {topicChartRows.map((t) => {
                  const active = selectedTopic === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTopic(active ? null : t.name)}
                      className="block w-full space-y-1 text-left"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className={cn('font-medium', active ? 'text-foreground underline underline-offset-2' : 'text-foreground')}>
                          {t.name}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{t.pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, (t.pct / 40) * 100)}%`, backgroundColor: active ? INK_1 : INK_2 }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              {/* Desktop/Tablet */}
              <div className="hidden sm:block overflow-x-auto">
                <div className="h-[410px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topicChartRows} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis type="number" domain={[0, 40]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: INK_3 }} />
                    <YAxis type="category" dataKey="name" width={248} tick={{ fontSize: 11, fill: INK_1 }} interval={0} />
                    <Tooltip
                      cursor={{ fill: TRACK_BG }}
                      formatter={(v: number, _n, props) => {
                        const cnt = props.payload.count;
                        return [`${v}% (${cnt} ${cnt === 1 ? 'source' : 'sources'})`, 'Share of outlooks'];
                      }}
                      contentStyle={{ fontSize: 12, borderColor: GRID_STROKE, borderRadius: 6 }}
                    />
                    <Bar
                      dataKey="pct"
                      barSize={13}
                      background={{ fill: TRACK_BG }}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(d) => setSelectedTopic(selectedTopic === d.name ? null : String(d.name))}
                    >
                      {topicChartRows.map((t) => (
                        <Cell key={t.name} fill={selectedTopic === t.name ? INK_1 : INK_2} />
                      ))}
                      <LabelList dataKey="pct" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fill: INK_1 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
              {activeTopicRow && (
                <div className="mt-2.5 border-t border-border pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {activeTopicRow.name} ({activeTopicRow.count} of {combinedCount} sources, {activeTopicRow.pct}%)
                    </span>
                    <button type="button" onClick={() => setSelectedTopic(null)} className="text-muted-foreground hover:text-foreground hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeTopicRow.sources.slice(0, 28).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
                        {s.name}
                      </a>
                    ))}
                    {activeTopicRow.sources.length > 28 && <span>+{activeTopicRow.sources.length - 28} more</span>}
                  </div>
                </div>
              )}
            </FigureCard>
          </section>

          {/* Topics inside each sector */}
        <section id="sectors" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Topics inside each sector</h2>
            <FigureCard
              title={`${activeSector.label} (% of ${activeSector.totalDocs} matching sources)`}
              rightSlot={
                <div className="flex flex-wrap gap-1">
                  {sectorBreakdowns.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setSelectedSector(sec.id);
                        setSelectedSectorTopic(null);
                      }}
                      className={cn(
                        'rounded-[4px] px-2 py-1 text-[11px] transition-colors',
                        selectedSector === sec.id
                          ? 'bg-muted font-semibold text-foreground'
                          : 'font-medium text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                      )}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>
              }
            >
              {/* Mobile: full-width stacked bars with zero horizontal scroll */}
              <div className="space-y-2.5 sm:hidden">
                {activeSector.topics.map((t) => {
                  const active = selectedSectorTopic === t.topic;
                  return (
                    <button
                      key={t.topic}
                      type="button"
                      onClick={() => setSelectedSectorTopic(active ? null : t.topic)}
                      className="block w-full space-y-1 text-left"
                    >
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className={cn('font-medium', active ? 'text-foreground underline underline-offset-2' : 'text-foreground')}>
                          {t.topic}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">{t.pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-muted/60">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, t.pct)}%`, backgroundColor: active ? INK_1 : INK_2 }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
              {/* Desktop/Tablet */}
              <div className="hidden sm:block overflow-x-auto">
                <div className="h-[296px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeSector.topics} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} />
                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: INK_3 }} />
                    <YAxis type="category" dataKey="topic" width={248} tick={{ fontSize: 11, fill: INK_1 }} interval={0} />
                    <Tooltip
                      cursor={{ fill: TRACK_BG }}
                      formatter={(v: number, _n, props) => {
                        const cnt = props.payload.count;
                        return [`${v}% (${cnt} ${cnt === 1 ? 'source' : 'sources'})`, 'Share in sector'];
                      }}
                      contentStyle={{ fontSize: 12, borderColor: GRID_STROKE, borderRadius: 6 }}
                    />
                    <Bar
                      dataKey="pct"
                      barSize={14}
                      background={{ fill: TRACK_BG }}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(d) => setSelectedSectorTopic(selectedSectorTopic === d.topic ? null : String(d.topic))}
                    >
                      {activeSector.topics.map((t) => (
                        <Cell key={t.topic} fill={selectedSectorTopic === t.topic ? INK_1 : INK_2} />
                      ))}
                      <LabelList dataKey="pct" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fill: INK_1 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
              {activeSectorTopic && (
                <div className="mt-2.5 border-t border-border pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">
                      {activeSectorTopic.topic} ({activeSectorTopic.count} of {activeSector.totalDocs} {activeSector.label} sources, {activeSectorTopic.pct}%)
                    </span>
                    <button type="button" onClick={() => setSelectedSectorTopic(null)} className="text-muted-foreground hover:text-foreground hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeSectorTopic.sources.slice(0, 28).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-foreground hover:underline">
                        {s.name}
                      </a>
                    ))}
                    {activeSectorTopic.sources.length > 28 && <span>+{activeSectorTopic.sources.length - 28} more</span>}
                  </div>
                </div>
              )}
            </FigureCard>
          </section>

          {/* Numeric distribution statistics */}
        <section id="spread" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Forecast ranges</h2>
            <p className="text-muted-foreground">
              Shaded bands mark the middle 50%; vertical ticks mark the median.
            </p>
          </div>
            <div className="divide-y divide-border/60 border-y border-border">
              {numericStats.map((s) => {
                const span = s.max - s.min || 1;
                const q1Pct = ((s.q1 - s.min) / span) * 100;
                const iqrPct = Math.max(((s.q3 - s.q1) / span) * 100, 2);
                const medPct = ((s.median - s.min) / span) * 100;
                return (
                  <div key={s.label} className="grid grid-cols-1 gap-3 py-3 text-xs md:grid-cols-[185px_1fr_270px] md:items-center md:gap-5">
                    <div>
                      <p className="font-semibold text-foreground">{s.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.n} sources</p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="relative h-4 w-full">
                        <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-border" />
                        <div className="absolute left-0 top-1/2 h-2.5 w-px -translate-y-1/2 bg-muted-foreground" />
                        <div className="absolute right-0 top-1/2 h-2.5 w-px -translate-y-1/2 bg-muted-foreground" />
                        <div
                          className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-[2px] bg-zinc-500/45"
                          style={{ left: `${q1Pct}%`, width: `${iqrPct}%` }}
                        />
                        <div
                          className="absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-zinc-900"
                          style={{ left: `${medPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
                        <span>{s.fmt(s.min)}</span>
                        <span>{s.fmt(s.max)}</span>
                      </div>
                    </div>
                    <div className="space-y-0.5 text-[11px] tabular-nums text-muted-foreground">
                      <p>Median <strong className="text-foreground">{s.fmt(s.median)}</strong> · Mean <strong className="text-foreground">{s.fmt(s.mean)}</strong></p>
                      <p><span className="whitespace-nowrap">Middle 50%:</span> <strong className="font-medium text-foreground">{s.fmt(s.q1)} to {s.fmt(s.q3)}</strong></p>
                      {s.note && <p className="text-[10.5px] leading-snug text-muted-foreground/85">{s.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

        <section id="themes" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">Topics mentioned together</h2>
            <p className="text-muted-foreground">
              Lines connect topics that appear together in 5 or more outlooks.
            </p>
          </div>
              <FigureCard>
                {/* Mobile: interactive network SVG natively laid out for 335px */}
                <div className="w-full sm:hidden">
                  <svg
                    viewBox="0 0 335 256"
                    className="block h-auto w-full"
                    role="img"
                    aria-label="Interactive network diagram of connected 2027 outlook themes"
                  >
                    {(() => {
                      const mNodes = themeGraph.nodes.map((node, idx) => {
                        const angle = (idx / themeGraph.nodes.length) * Math.PI * 2 - Math.PI / 2;
                        const mx = Math.round(167.5 + 64 * Math.cos(angle));
                        const my = Math.round(128 + 74 * Math.sin(angle));
                        const cosA = Math.cos(angle);
                        const sinA = Math.sin(angle);
                        const align: 'start' | 'middle' | 'end' =
                          Math.abs(cosA) < 0.25 ? 'middle' : cosA > 0 ? 'start' : 'end';
                        const lx = align === 'middle' ? mx : mx + (cosA > 0 ? 10 : -10);
                        const ly = align === 'middle' ? my + (sinA < 0 ? -13 : 17) : my + 3;
                        const shortMap: Record<string, string> = {
                          'Inflation (CPI / PCE)': 'Inflation',
                          'Pricing, payback & SaaS': 'Pricing & ROI',
                          'Pricing, payback': 'Pricing & ROI',
                        };
                        const baseLabel = node.label.split(' & ')[0];
                        const shortLabel = shortMap[node.label] ?? shortMap[baseLabel] ?? baseLabel;
                        return { ...node, mx, my, lx, ly, align, shortLabel };
                      });
                      const byId = new Map(mNodes.map((n) => [n.id, n]));
                      return (
                        <>
                          {themeGraph.edges.map((edge) => {
                            const a = byId.get(edge.from);
                            const b = byId.get(edge.to);
                            if (!a || !b) return null;
                            const isHot = activeThemeNode && (edge.from === activeThemeNode.id || edge.to === activeThemeNode.id);
                            const w = 0.8 + (edge.count / themeGraph.maxEdge) * 2.2;
                            return (
                              <line
                                key={`m-${edge.from}-${edge.to}`}
                                x1={a.mx}
                                y1={a.my}
                                x2={b.mx}
                                y2={b.my}
                                stroke={isHot ? INK_1 : GRID_STROKE}
                                strokeOpacity={isHot ? 0.65 : 0.85}
                                strokeWidth={isHot ? w : 0.8}
                              />
                            );
                          })}
                          {mNodes.map((node) => {
                            const active = activeThemeNode?.id === node.id;
                            const linked = connectedThemeEdges.some((e) => e.from === node.id || e.to === node.id);
                            return (
                              <g
                                key={`m-${node.id}`}
                                onClick={() => setSelectedThemeNode(node.id)}
                                className="cursor-pointer"
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedThemeNode(node.id); } }}
                              >
                                <circle
                                  cx={node.mx}
                                  cy={node.my}
                                  r={active ? 6.5 : linked ? 5 : 4}
                                  fill={active ? INK_1 : linked ? INK_2 : '#ffffff'}
                                  stroke={active ? INK_1 : linked ? INK_2 : '#a1a1aa'}
                                  strokeWidth="1.2"
                                />
                                <text
                                  x={node.lx}
                                  y={node.ly}
                                  textAnchor={node.align}
                                  fontSize="9"
                                  fontWeight={active ? '700' : linked ? '600' : '400'}
                                  fill={active ? INK_1 : linked ? INK_1 : INK_3}
                                  fontFamily="system-ui, sans-serif"
                                >
                                  {node.shortLabel} ({node.count})
                                </text>
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>
                </div>
                {/* Desktop/Tablet: SVG network diagram */}
                <div className="hidden sm:block w-full">
                  <svg
                    width="760"
                    height="264"
                    viewBox="0 0 760 264"
                    className="block h-auto w-full"
                    role="img"
                    aria-label="Interactive network diagram of connected 2027 outlook themes"
                  >
                    {themeGraph.edges.map((edge) => {
                      const a = themeGraph.nodes.find((n) => n.id === edge.from);
                      const b = themeGraph.nodes.find((n) => n.id === edge.to);
                      if (!a || !b) return null;
                      const isHot = activeThemeNode && (edge.from === activeThemeNode.id || edge.to === activeThemeNode.id);
                      const w = 1 + (edge.count / themeGraph.maxEdge) * 3.5;
                      return (
                        <line
                          key={`${edge.from}-${edge.to}`}
                          x1={a.x}
                          y1={a.y}
                          x2={b.x}
                          y2={b.y}
                          stroke={isHot ? INK_1 : GRID_STROKE}
                          strokeOpacity={isHot ? 0.65 : 0.85}
                          strokeWidth={isHot ? w : 1}
                        />
                      );
                    })}
                    {themeGraph.nodes.map((node) => {
                      const active = activeThemeNode?.id === node.id;
                      const linked = connectedThemeEdges.some((e) => e.from === node.id || e.to === node.id);
                      return (
                        <g
                          key={node.id}
                          onClick={() => setSelectedThemeNode(node.id)}
                          className="cursor-pointer focus:outline-none focus-visible:[&>circle]:stroke-[#18181b] focus-visible:[&>circle]:stroke-[2.5]"
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedThemeNode(node.id); } }}
                        >
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={active ? 8.5 : linked ? 6.5 : 5.5}
                            fill={active ? INK_1 : linked ? INK_2 : '#ffffff'}
                            stroke={active ? INK_1 : linked ? INK_2 : '#a1a1aa'}
                            strokeWidth="1.5"
                          />
                          <text
                            x={node.lx}
                            y={node.ly}
                            textAnchor={node.align}
                            fontSize="11.5"
                            fontWeight={active ? '700' : linked ? '600' : '400'}
                            fill={active ? INK_1 : linked ? INK_1 : INK_3}
                            fontFamily="system-ui, sans-serif"
                          >
                            {node.label} ({node.count})
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
                {activeThemeNode && (
                  <div className="mt-2.5 min-h-[76px] border-t border-border pt-2.5 text-xs leading-relaxed">
                    <p className="font-semibold text-foreground">
                      {activeThemeNode.label} ({activeThemeNode.count} outlooks) most often pairs with:
                    </p>
                    <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-muted-foreground">
                      {connectedThemeEdges.map((e) => {
                        const other = e.from === activeThemeNode.id ? e.to : e.from;
                        return (
                          <span key={other} className="whitespace-nowrap">
                            {other} ({e.count})
                          </span>
                        );
                      })}
                    </p>
                  </div>
                )}
              </FigureCard>
        </section>

        <section id="macro-tone" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Outlook tone by region</h2>
              <FigureCard title={`${totalCount} institutional reports`}>
                <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_1 }} /> Positive</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_2 }} /> Neutral</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: INK_4 }} /> Cautious</span>
                </div>
                <div className="divide-y divide-border/60 border-y border-border">
                  {regionStances.map((r) => {
                    const active = activeRegionRow?.region === r.region;
                    const posW = (r.positive / r.total) * 100;
                    const neutW = (r.neutral / r.total) * 100;
                    const cautW = (r.cautious / r.total) * 100;
                    return (
                      <button
                        key={r.region}
                        type="button"
                        onClick={() => setSelectedRegion(r.region)}
                        className={cn(
                          'grid w-full grid-cols-[110px_1fr_104px] items-center gap-3 py-2 text-left text-xs transition-colors sm:grid-cols-[124px_1fr_112px]',
                          active ? 'bg-muted/40 font-semibold' : 'hover:bg-muted/20'
                        )}
                      >
                        <span className="truncate">{r.region}</span>
                        <div className="flex h-3 w-full overflow-hidden rounded-[2px] bg-muted/50">
                          {posW > 0 && <span style={{ width: `${posW}%`, backgroundColor: INK_1 }} />}
                          {neutW > 0 && <span style={{ width: `${neutW}%`, backgroundColor: INK_2 }} />}
                          {cautW > 0 && <span style={{ width: `${cautW}%`, backgroundColor: INK_4 }} />}
                        </div>
                        <span className="text-right tabular-nums text-[11px] text-muted-foreground">
                          {r.posPct}% positive ({r.total})
                        </span>
                      </button>
                    );
                  })}
                </div>
                {activeRegionRow && (
                  <p className="mt-2.5 min-h-[24px] text-xs text-muted-foreground">
                    <strong className="text-foreground">{activeRegionRow.region} ({activeRegionRow.total} reports):</strong>{' '}
                    {activeRegionRow.positive} positive ({activeRegionRow.posPct}%), {activeRegionRow.neutral} neutral, and {activeRegionRow.cautious} cautious.
                  </p>
                )}
              </FigureCard>
        </section>

        {/* Shared views and open debates */}
        <section id="consensus" className="scroll-mt-20 space-y-8 border-t border-border pt-10">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">Common views and open debates</h2>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shared views</h3>
            <div className="divide-y divide-border/60 border-y border-border">
              {data.xPredictions.consensus.map((item) => {
                const active = voiceFilter?.label === item.title;
                const matchCount = unifiedSources.filter((s) => matchesVoice(s.name, s.sub, item.voices)).length;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => filterSourcesByVoices(item.title, item.voices)}
                    className={cn(
                      'flex w-full flex-col gap-1 py-3.5 text-left text-xs leading-relaxed transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-6',
                      active ? 'bg-muted/40 px-3 -mx-3 rounded-md' : 'hover:bg-muted/30'
                    )}
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="font-semibold text-foreground">{item.title}</p>
                      <p className="text-muted-foreground">{item.summary}</p>
                    </div>
                    <span className="shrink-0 font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground">
                      See sources ({matchCount})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Open debates</h3>
            <div className="divide-y divide-border/60 border-y border-border">
              {data.xPredictions.splits.map((s) => {
                const voices = SPLIT_VOICES[s.topic] ?? [];
                const active = voiceFilter?.label === s.topic;
                const matchCount = unifiedSources.filter((src) => matchesVoice(src.name, src.sub, voices)).length;
                return (
                  <button
                    key={s.topic}
                    type="button"
                    onClick={() => filterSourcesByVoices(s.topic, voices)}
                    className={cn(
                      'block w-full space-y-2 py-4 text-left text-xs leading-relaxed transition-colors',
                      active ? 'bg-muted/40 px-3 -mx-3 rounded-md' : 'hover:bg-muted/30'
                    )}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-foreground">{s.topic}</p>
                      <span className="shrink-0 font-medium text-foreground underline decoration-border underline-offset-2 hover:decoration-foreground">
                        See sources ({matchCount})
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-6">
                      <p className="text-muted-foreground"><strong className="text-foreground">Optimistic:</strong> {s.bullSide}</p>
                      <p className="text-muted-foreground"><strong className="text-foreground/75">Cautious:</strong> {s.cautiousSide}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sources & 16-column forecast table */}
        <section id="sources" className="scroll-mt-20 space-y-5 border-t border-border pt-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              {compareMode === 'all' ? `Sources (${filteredPrimary.length})` : `Forecast table (${filteredInstitutions.length})`}
            </h2>
            <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
              <div className="flex flex-1 items-center gap-1 border-b border-border text-xs sm:flex-initial">
                {([
                  ['all', `All Sources (${combinedCount})`],
                  ['numbers', `Forecast Table (${numericCount})`],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCompareMode(mode)}
                    className={cn(
                      'group -mb-px border-b-2 pb-1 transition-colors',
                      compareMode === mode
                        ? 'border-foreground font-semibold text-foreground'
                        : 'border-transparent font-medium text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="inline-block rounded-[4px] px-2 py-1 transition-colors group-hover:bg-muted/70">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              {compareMode === 'numbers' && (
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted/50"
                >
                  <Download className="h-3.5 w-3.5" /> CSV
                </button>
              )}
            </div>
          </div>

          {compareMode === 'numbers' && (
          <div className="space-y-3 border-b border-border pb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search source, risk, or keyword..."
                className="h-8 w-full rounded-[4px] border border-border bg-background pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-zinc-400"
              />
            </div>

            <div className="flex flex-col gap-2.5 text-xs sm:flex-row sm:flex-wrap sm:items-center">
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
                <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400 sm:w-auto">
                  {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All types' : c}</option>)}
                </select>
                <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400 sm:w-auto">
                  {regions.map((r) => <option key={r} value={r}>{r === 'All' ? 'All regions' : r}</option>)}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:pl-2">
                {([
                  ['any', 'All'],
                  ['gdp', 'GDP'],
                  ['rates', 'Rates'],
                  ['equities', 'S&P/EPS'],
                  ['commodities', 'Gold/Oil/FX'],
                  ['ai', 'AI Capex'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMatrixFilter(id)}
                    className={cn(
                      'border-b-2 pb-0.5 font-medium transition-colors',
                      matrixFilter === id ? 'border-foreground text-foreground font-semibold' : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <span className="text-muted-foreground sm:ml-auto">
                <strong className="text-foreground">{filteredInstitutions.length}</strong> shown
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetCompareFilters}
                    className="ml-2 text-foreground underline underline-offset-2 hover:text-muted-foreground"
                  >
                    Reset
                  </button>
                )}
              </span>
            </div>
          </div>
          )}

          {compareMode === 'numbers' && (filteredInstitutions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
              No matching sources.{' '}
              <button type="button" onClick={resetCompareFilters} className="font-medium text-foreground underline underline-offset-2">
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground">
                CPI = inflation · Fed = US policy rate · ECB = European Central Bank rate · 10Y UST = 10-year US Treasury yield · EPS = earnings per share · - = not published. Scroll horizontally to view all columns →
              </p>
              <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[1150px] text-left text-xs">
                <thead className="border-b border-border bg-muted/40 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="sticky left-0 bg-muted/40 px-3 py-2.5 font-semibold">Institution</th>
                    <th className="px-2.5 py-2.5 font-semibold">Global</th>
                    <th className="px-2.5 py-2.5 font-semibold">US GDP</th>
                    <th className="px-2.5 py-2.5 font-semibold">Euro</th>
                    <th className="px-2.5 py-2.5 font-semibold">China</th>
                    <th className="px-2.5 py-2.5 font-semibold">India</th>
                    <th className="px-2.5 py-2.5 font-semibold">Japan</th>
                    <th className="px-2.5 py-2.5 font-semibold">US CPI</th>
                    <th className="px-2.5 py-2.5 font-semibold">Fed</th>
                    <th className="px-2.5 py-2.5 font-semibold">ECB</th>
                    <th className="px-2.5 py-2.5 font-semibold">10Y UST</th>
                    <th className="px-2.5 py-2.5 font-semibold">S&amp;P 500</th>
                    <th className="px-2.5 py-2.5 font-semibold">EPS</th>
                    <th className="px-2.5 py-2.5 font-semibold">Gold</th>
                    <th className="px-2.5 py-2.5 font-semibold">Oil</th>
                    <th className="px-2.5 py-2.5 font-semibold">AI Capex</th>
                    <th className="px-2.5 py-2.5 font-semibold">FX</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredInstitutions.map((i) => (
                    <tr key={i.slug} className="hover:bg-muted/20">
                      <td className="sticky left-0 bg-background px-3 py-2 font-semibold whitespace-nowrap">
                        <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-foreground hover:underline underline-offset-2">{i.name}</a>
                      </td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.globalGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.usGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.euroGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.chinaGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.indiaGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.japanGdp ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.usInflation ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.fedRate ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.ecbRate ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.us10y ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums font-semibold whitespace-nowrap">{i.forecasts.sp500 ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.epsGrowth ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums font-semibold whitespace-nowrap">{i.forecasts.gold ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.oil ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.aiCapex ?? '-'}</td>
                      <td className="px-2.5 py-2 tabular-nums whitespace-nowrap">{i.forecasts.fx ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          ))}

          {compareMode === 'all' && (
          <div className="space-y-4 text-sm leading-relaxed text-foreground">
            <div className="flex flex-col gap-2.5 text-xs sm:flex-row sm:items-center">
              <div className="flex w-full shrink-0 items-center gap-1 border-b border-border sm:w-auto">
                {([
                  ['All', 'All'],
                  ['Institutional', 'Institutional'],
                  ['Memos', 'Investors & Founders'],
                ] as const).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPKind(k)}
                    className={cn(
                      'group -mb-px border-b-2 pb-1 transition-colors',
                      pKind === k
                        ? 'border-foreground font-semibold text-foreground'
                        : 'border-transparent font-medium text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <span className="inline-block rounded-[4px] px-2 py-1 transition-colors group-hover:bg-muted/70">
                      {label}
                    </span>
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-1 sm:flex-row sm:items-center">
                <input
                  type="search"
                  value={pQuery}
                  onChange={(e) => setPQuery(e.target.value)}
                  placeholder="Search sources..."
                  className="h-8 w-full rounded-[4px] border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-zinc-400 sm:min-w-[180px] sm:flex-1"
                />
                <div className="flex items-center gap-2 sm:shrink-0">
                  <select
                    value={pTheme}
                    onChange={(e) => setPTheme(e.target.value)}
                    aria-label="Filter by topic"
                    className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400 sm:w-48"
                  >
                    <option value="All">All topics</option>
                    {data.xPredictions.themeBreakdown.length > 0 && topicShares.map((t) => (
                      <option key={t.topic} value={t.topic}>
                        {t.topic} ({t.count})
                      </option>
                    ))}
                  </select>
                  {hasSourceFilters && (
                    <button
                      type="button"
                      onClick={() => { setPQuery(''); setPKind('All'); setPTheme('All'); setVoiceFilter(null); resetCompareFilters(); }}
                      className="shrink-0 font-medium text-foreground underline underline-offset-2 hover:text-muted-foreground"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            </div>
            {voiceFilter && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  Filtered by <strong className="text-foreground">{voiceFilter.label}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setVoiceFilter(null)}
                  className="font-medium text-foreground underline underline-offset-2 hover:text-muted-foreground"
                >
                  Clear
                </button>
              </div>
            )}
            {pKind === 'Institutional' && (
              <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400">
                  {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All types' : c}</option>)}
                </select>
                <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400">
                  {regions.map((r) => <option key={r} value={r}>{r === 'All' ? 'All regions' : r}</option>)}
                </select>
                <select aria-label="Macro stance" value={macroFilter} onChange={(e) => setMacroFilter(e.target.value)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400">
                  <option value="All">All macro</option>
                  <option value="Bullish">Bullish</option>
                  <option value="Constructive">Constructive</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Cautious">Cautious</option>
                </select>
                <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="h-8 w-full rounded-[4px] border border-border bg-background px-2.5 text-foreground outline-none focus:ring-1 focus:ring-zinc-400">
                  <option value="name">Sort: A to Z</option>
                  <option value="sp500">Highest S&amp;P target</option>
                  <option value="forecasts">Most numbers</option>
                </select>
              </div>
            )}

            {compareSlugs.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">
                  <strong className="text-foreground">Compare ({compareSlugs.length}/4):</strong>{' '}
                  {comparedInstitutions.map((i) => i.name).join(', ')}
                  {compareSlugs.length === 1 && ' · Pick 1+ more'}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={compareSlugs.length < 2}
                    onClick={() => setShowCompare(true)}
                    className="rounded-[4px] bg-foreground px-2.5 py-1 font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    View comparison ({compareSlugs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareSlugs([])}
                    className="font-medium text-foreground underline underline-offset-2 hover:text-muted-foreground"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {filteredPrimary.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
                No matching sources.{' '}
                <button
                  type="button"
                  onClick={() => { setPQuery(''); setPKind('All'); setPTheme('All'); setVoiceFilter(null); resetCompareFilters(); }}
                  className="font-medium text-foreground underline underline-offset-2"
                >
                  Reset filters
                </button>
              </div>
            ) : (
            <div className="divide-y divide-border/60 border-t border-border">
              {filteredPrimary.map((item) => {
                if (item.inst) {
                  const inst = item.inst;
                  const expanded = expandedSlugs.has(inst.slug);
                  const selected = compareSlugs.includes(inst.slug);
                  const chips: [string, string][] = [];
                  if (inst.forecasts.usGdp) chips.push(['US GDP', inst.forecasts.usGdp]);
                  if (inst.forecasts.globalGdp) chips.push(['Global', inst.forecasts.globalGdp]);
                  if (inst.forecasts.sp500) chips.push(['S&P', String(inst.forecasts.sp500)]);
                  if (inst.forecasts.gold) chips.push(['Gold', inst.forecasts.gold]);
                  if (inst.forecasts.fedRate) chips.push(['Fed', inst.forecasts.fedRate]);
                  if (inst.forecasts.aiCapex) chips.push(['AI Capex', inst.forecasts.aiCapex]);
                  return (
                    <article key={item.key} className={cn('space-y-2 py-4 transition-colors', selected && 'bg-muted/40 px-3 -mx-3 rounded-md')}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-foreground">
                            {inst.name}{' '}
                            <span className="text-xs font-normal text-muted-foreground">· {inst.category} · {inst.region}</span>
                          </p>
                          <p className="text-[11px] text-muted-foreground">{item.sourceTitle}</p>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => toggleCompare(inst.slug)}
                            aria-pressed={selected}
                            className={cn(
                              'rounded-[4px] border px-2 py-1 text-[11px] font-medium transition-colors',
                              selected
                                ? 'border-foreground bg-foreground text-background'
                                : 'border-border bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                            )}
                          >
                            {selected ? 'Comparing' : '+ Compare'}
                          </button>
                          <a href={inst.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-2">
                            Source <MoveUpRight className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                        <span>Macro: <span className={stanceTextClass(inst.stance.macro)}>{inst.stance.macro}</span></span>
                        <span>Equities: <span className={stanceTextClass(inst.stance.equities)}>{inst.stance.equities}</span></span>
                        <span>Bonds: <span className={stanceTextClass(inst.stance.bonds)}>{inst.stance.bonds}</span></span>
                        <span>AI: <span className={stanceTextClass(inst.stance.ai)}>{inst.stance.ai}</span></span>
                      </div>
                      <p className="text-sm leading-relaxed text-foreground/90">{inst.headlineThesis}</p>
                      {chips.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
                          {chips.map(([k, v]) => (
                            <span key={k}><span className="text-muted-foreground">{k}:</span> <strong className="text-foreground">{v}</strong></span>
                          ))}
                        </div>
                      )}
                      {expanded && (
                        <div className="mt-2 space-y-3 border-t border-border/60 pt-3 text-xs leading-relaxed">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Key calls</p>
                              <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                                {inst.keyCalls.map((c, idx) => <li key={idx}>{c}</li>)}
                              </ul>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Top risks</p>
                              <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                                {inst.topRisks.map((r, idx) => <li key={idx}>{r}</li>)}
                              </ul>
                            </div>
                          </div>
                          {inst.notableQuote && (
                            <blockquote className="border-l border-border pl-3 italic text-muted-foreground">
                              &ldquo;{inst.notableQuote}&rdquo;
                            </blockquote>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleExpand(inst.slug)}
                        className="inline-flex items-center gap-1 pt-0.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-2"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {expanded ? 'Hide details' : 'Read key calls & risks'}
                      </button>
                    </article>
                  );
                }
                return (
                <article key={item.key} className="space-y-1 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-foreground">
                      {item.name}{' '}
                      <span className="text-xs font-normal text-muted-foreground">· {item.sub}</span>
                    </p>
                    <span className="text-[11px] text-muted-foreground">{item.kindLabel}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground/90">{item.text}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-muted-foreground">
                    <span>{item.tag}</span>
                    <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-muted-foreground hover:text-foreground hover:underline underline-offset-2">
                      {item.sourceTitle} <MoveUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </article>
                );
              })}
            </div>
            )}
          </div>
          )}
        </section>
      </article>

      {/* Sticky bottom bar when comparing firms */}
      {compareSlugs.length > 0 && !showCompare && (
        <div className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100vw-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2 rounded-[6px] border border-foreground/20 bg-background/95 px-3 py-2 text-xs shadow-md backdrop-blur">
          <span className="truncate text-muted-foreground">
            <strong className="text-foreground">{compareSlugs.length}/4</strong> selected
            {compareSlugs.length === 1 && ' · Pick 1+ more'}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              disabled={compareSlugs.length < 2}
              onClick={() => setShowCompare(true)}
              className="rounded-[4px] bg-foreground px-2.5 py-1 font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              View comparison ({compareSlugs.length})
            </button>
            <button
              type="button"
              onClick={() => setCompareSlugs([])}
              className="px-1 text-muted-foreground hover:text-foreground"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Bordered comparison modal */}
      {showCompare && comparedInstitutions.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Side-by-side comparison"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setShowCompare(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-5xl overflow-auto rounded-lg border border-border bg-background p-5 space-y-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-semibold text-foreground">Comparison ({comparedInstitutions.length})</h2>
              <button type="button" onClick={() => setShowCompare(false)} aria-label="Close" className="p-1 text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border">
                    <th className="sticky left-0 z-10 w-24 bg-background py-2 pr-3 font-semibold text-muted-foreground">Metric</th>
                    {comparedInstitutions.map((i) => (
                      <th key={i.slug} className="min-w-[160px] px-3 py-2 font-semibold text-foreground">{i.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {[
                    ['Macro', (i: InstitutionOutlook) => i.stance.macro],
                    ['Equities', (i: InstitutionOutlook) => i.stance.equities],
                    ['Bonds', (i: InstitutionOutlook) => i.stance.bonds],
                    ['AI view', (i: InstitutionOutlook) => i.stance.ai],
                    ['US GDP', (i: InstitutionOutlook) => i.forecasts.usGdp ?? '-'],
                    ['China GDP', (i: InstitutionOutlook) => i.forecasts.chinaGdp ?? '-'],
                    ['India GDP', (i: InstitutionOutlook) => i.forecasts.indiaGdp ?? '-'],
                    ['US CPI', (i: InstitutionOutlook) => i.forecasts.usInflation ?? '-'],
                    ['Fed rate', (i: InstitutionOutlook) => i.forecasts.fedRate ?? '-'],
                    ['10Y UST', (i: InstitutionOutlook) => i.forecasts.us10y ?? '-'],
                    ['S&P 500', (i: InstitutionOutlook) => String(i.forecasts.sp500 ?? '-')],
                    ['Gold', (i: InstitutionOutlook) => i.forecasts.gold ?? '-'],
                    ['Oil', (i: InstitutionOutlook) => i.forecasts.oil ?? '-'],
                    ['AI capex', (i: InstitutionOutlook) => i.forecasts.aiCapex ?? '-'],
                    ['View', (i: InstitutionOutlook) => i.headlineThesis],
                  ].map(([label, fn]) => (
                    <tr key={label as string}>
                      <td className="sticky left-0 z-10 bg-background py-2 pr-3 align-top font-medium text-muted-foreground">{label as string}</td>
                      {comparedInstitutions.map((i) => (
                        <td key={i.slug} className="px-3 py-2 align-top text-foreground">{(fn as (x: InstitutionOutlook) => string)(i)}</td>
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
