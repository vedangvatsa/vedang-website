'use client';

import React, { useMemo, useState } from 'react';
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

type TabId = 'summary' | 'analysis' | 'sources';
type CompareMode = 'all' | 'numbers';
type MetricChartId = 'sp500' | 'gold' | 'aiCapex' | 'usGdp' | 'globalGdp';
type StanceDim = keyof InstitutionOutlook['stance'];

const BLUE_1 = 'hsl(210, 90%, 35%)';
const BLUE_2 = 'hsl(210, 72%, 48%)';
const NEUTRAL_BAR = '#e3e3e0';
const SEMANTIC_POS = 'hsl(160, 75%, 32%)';
const SEMANTIC_WARN = 'hsl(38, 82%, 44%)';
const SEMANTIC_NEG = 'hsl(0, 68%, 46%)';

function stanceBucket(val: string): 'Positive' | 'Balanced' | 'Cautious' | 'NotStated' {
  if (val === 'Bullish' || val === 'Overweight' || val === 'Constructive') return 'Positive';
  if (val === 'Selective' || val === 'Neutral') return 'Balanced';
  if (val === 'Cautious' || val === 'Underweight' || val === 'Skeptical' || val === 'Bearish') return 'Cautious';
  return 'NotStated';
}

function stanceTextClass(val: string): string {
  const b = stanceBucket(val);
  if (b === 'Positive') return 'text-[#157a55] font-medium';
  if (b === 'Cautious') return 'text-[#a14d12] font-medium';
  if (b === 'Balanced') return 'text-[#37352f]';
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
    source: string;
    domain: [number, number];
    unit: (v: number) => string;
    rows: { firm: string; value: number; label: string }[];
  }
> = {
  sp500: {
    label: 'S&P 500',
    title: 'Year-End 2027 S&P 500 Targets (19 sources)',
    source: 'Midpoint plotted for ranges. J.P. Morgan Wealth upside (8,600) shown beside Research (8,200).',
    domain: [7200, 9200],
    unit: (v) => v.toLocaleString(),
    rows: [
      { firm: 'Franklin Templeton', value: 7600, label: '7,400 to 7,800' },
      { firm: 'Bank of America', value: 7800, label: '7,800' },
      { firm: 'Evercore ISI', value: 7900, label: '7,900' },
      { firm: 'Deutsche Bank', value: 8200, label: '8,200' },
      { firm: 'Jefferies', value: 8200, label: '8,200' },
      { firm: 'J.P. Morgan Research', value: 8200, label: '8,200' },
      { firm: 'KKR', value: 8200, label: '8,200' },
      { firm: 'UBS', value: 8200, label: '8,200' },
      { firm: 'BMO Private', value: 8300, label: '8,300' },
      { firm: 'Citi', value: 8300, label: '8,300' },
      { firm: 'Wells Fargo', value: 8300, label: '8,200 to 8,400' },
      { firm: 'Pictet AM', value: 8350, label: '8,350' },
      { firm: 'Standard Chartered', value: 8400, label: '8,400' },
      { firm: 'Societe Generale', value: 8500, label: '8,500' },
      { firm: 'Yardeni Research', value: 8500, label: '8,500 (to 9,000)' },
      { firm: 'Oppenheimer', value: 8550, label: '8,550' },
      { firm: 'J.P. Morgan Wealth', value: 8600, label: '8,600 (upside)' },
      { firm: 'Morgan Stanley', value: 8700, label: '8,700' },
      { firm: 'Fundstrat', value: 8900, label: '8,900' },
    ],
  },
  gold: {
    label: 'Gold',
    title: 'Gold 2027 Targets ($/oz)',
    source: 'J.P. Morgan Research cites $6,300/oz as a multi-year bull case.',
    domain: [3500, 6800],
    unit: (v) => `$${v.toLocaleString()}/oz`,
    rows: [
      { firm: 'State Street', value: 4000, label: '~$4,000' },
      { firm: 'Standard Chartered', value: 4300, label: '$4,300' },
      { firm: 'Wells Fargo', value: 4400, label: '$4,300 to $4,500' },
      { firm: 'Deutsche Bank', value: 4500, label: '$4,500' },
      { firm: 'Pictet AM', value: 4500, label: '~$4,500' },
      { firm: 'UBS', value: 5000, label: '$5,000' },
      { firm: 'J.P. Morgan Research', value: 6300, label: '$6,300 (long-term)' },
    ],
  },
  aiCapex: {
    label: 'AI Spending',
    title: '2027 Cloud & Data-Center Capital Spending ($T)',
    source: 'Merrill Lynch covers the 15 largest data-center developers. Separately, Gartner forecasts $4.05T in total global AI spending.',
    domain: [0, 2.0],
    unit: (v) => `$${v.toFixed(1)}T`,
    rows: [
      { firm: 'J.P. Morgan AM', value: 1.1, label: '$1.1T' },
      { firm: 'State Street', value: 1.1, label: '>$1.1T' },
      { firm: 'Standard Chartered', value: 1.2, label: '$1.2T' },
      { firm: 'Merrill Lynch', value: 1.4, label: '>$1.4T' },
      { firm: 'UBS', value: 1.4, label: '$1.4T' },
      { firm: 'Barclays Private', value: 1.5, label: '>$1.5T' },
      { firm: 'Morgan Stanley', value: 1.7, label: '$1.7T' },
      { firm: 'Pictet AM', value: 1.7, label: '$1.7T' },
    ],
  },
  usGdp: {
    label: 'US GDP',
    title: '2027 US Real GDP Growth (%)',
    source: 'Official US Fed and Vanguard measure Q4-over-Q4 change. UBS (2.3%) and World Bank Jun 2026 (2.1%) included.',
    domain: [0, 3.5],
    unit: (v) => `${v.toFixed(1)}%`,
    rows: [
      { firm: 'J.P. Morgan AM', value: 1.6, label: '1.6%' },
      { firm: 'CIBC Economics', value: 1.8, label: '1.8%' },
      { firm: 'BlackRock', value: 2.0, label: '~2.0%' },
      { firm: 'BNY Mellon', value: 2.0, label: '~2.0%' },
      { firm: 'Credit Agricole', value: 2.0, label: '2.0%' },
      { firm: 'Moodys', value: 2.0, label: '~2.0%' },
      { firm: 'MUFG Bank', value: 2.0, label: '<=2.0%' },
      { firm: 'Barclays PB', value: 2.1, label: '2.1%' },
      { firm: 'Deutsche Bank', value: 2.1, label: '2.1%' },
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
      { firm: 'BNP Paribas', value: 2.85, label: '2.8% to 2.9%' },
      { firm: 'Vanguard', value: 3.0, label: '3.0% (Q4/Q4)' },
    ],
  },
  globalGdp: {
    label: 'Global GDP',
    title: '2027 Global Real GDP Growth (%)',
    source: 'World Bank (Jun 2026) and UN DESA (mid-2026) predate late-2026 IMF and OECD updates.',
    domain: [2.0, 3.8],
    unit: (v) => `${v.toFixed(1)}%`,
    rows: [
      { firm: 'HSBC AM', value: 2.7, label: '2.7%' },
      { firm: 'J.P. Morgan GR', value: 2.7, label: '2.7%' },
      { firm: 'Pictet AM', value: 2.7, label: '2.7%' },
      { firm: 'Goldman Sachs', value: 2.8, label: '2.8%' },
      { firm: 'UN DESA', value: 2.8, label: '2.8%' },
      { firm: 'World Bank', value: 2.8, label: '2.8%' },
      { firm: 'Allianz', value: 3.0, label: '~3.0%' },
      { firm: 'Oxford Economics', value: 3.0, label: '3.0%' },
      { firm: 'State Street', value: 3.0, label: '3.0%' },
      { firm: 'Wells Fargo', value: 3.0, label: '3.0%' },
      { firm: 'Barclays PB', value: 3.2, label: '3.2%' },
      { firm: 'Amundi', value: 3.3, label: '3.3%' },
      { firm: 'OECD', value: 3.3, label: '3.3%' },
      { firm: 'Deutsche Bank', value: 3.4, label: '3.4%' },
      { firm: 'DWS', value: 3.4, label: '3.4%' },
      { firm: 'EY-Parthenon', value: 3.4, label: '3.4%' },
      { firm: 'IMF', value: 3.4, label: '3.4%' },
      { firm: 'Merrill Lynch', value: 3.4, label: '3.4%' },
      { firm: 'UBS', value: 3.5, label: '3.5%' },
    ],
  },
};

const TRANSMISSION_NODES = [
  {
    id: 'oil',
    label: 'Oil & Hormuz',
    sub: '$70 to $110 a barrel',
    x: 9, y: 12, w: 172, h: 56,
    summary: "Oil passing through the Strait of Hormuz dropped from 21 million to 5 million barrels a day (Apollo). Moody's and Credit Agricole assume $90 to $110 a barrel early in 2027; ING, J.P. Morgan, and Standard Chartered model easing toward $70 to $77 later.",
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
    sub: '4.00% to 5.00% Fed',
    x: 389, y: 12, w: 172, h: 56,
    summary: 'Widest split across rate forecasts: Wells Fargo models 3 US Fed hikes to 4.75% to 5.00%; ABN AMRO models 0.75% of cuts starting late in 2027.',
    firms: ['Wells Fargo', 'Allianz', 'ABN AMRO', 'ING', 'Goldman Sachs', 'Standard Chartered'],
  },
  {
    id: 'yields',
    label: 'Bond Yields & Debt',
    sub: '4.5% to 5.5% 10-yr',
    x: 579, y: 12, w: 172, h: 56,
    summary: "US budget deficits (5% to 8% of GDP), the Spring debt-ceiling deadline, and France's April 2027 election hold 10-year US Treasury yield targets between 4.5% (Pictet) and 5.0% to 5.5% (Wells Fargo).",
    firms: ['BlackRock', 'Wells Fargo', 'BNY Mellon', 'ABN AMRO', 'Lazard', 'Pictet AM'],
  },
  {
    id: 'ai',
    label: 'AI Spending & Debt',
    sub: '$1.1T to $1.7T',
    x: 65, y: 122, w: 186, h: 58,
    summary: 'Debt rises from 25% to 40% of AI capex (Standard Chartered); AI issuers hit 49% of new high-grade bonds (Apollo). RBC flags 5 to 7 year gas-turbine waits; HCLTech, HANetf, and mPower track ASIC, nuclear SMR, and orbital power limits.',
    firms: ['Apollo', 'Standard Chartered', 'Pictet AM', 'RBC Capital Markets', 'HCLTech', 'HANetf', 'mPower Tech'],
  },
  {
    id: 'equities',
    label: 'Stocks, Crypto & Assets',
    sub: 'S&P 7,400 to 8,900',
    x: 287, y: 122, w: 186, h: 58,
    summary: 'Tech drives 80% of 2027 S&P 500 profit growth (Schwab) while institutions broaden into industrials, India, and Japan. In crypto, 21Shares forecasts tokenized RWAs rising from $5T to $15T, while CoinShares sees BTC range-bound until Fed cuts.',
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
  { step: '2. Borrowing', value: '25% to 40%', sub: 'Debt-funded capex', detail: 'Standard Chartered expects debt to cover 40% of AI capital spending in 2027, up from 25% in 2026. Pictet counts over $4T in debt plus off-balance-sheet deals.' },
  { step: '3. Bond Market', value: '49%', sub: 'Of new debt', detail: 'Apollo tracks negative big-tech free cash flow across 2026 to 2027, with AI issuers making up 49% of net new high-grade corporate bond supply. Merrill Lynch notes top data-center developer bond yields jumped from under 5% to ~7%.' },
  { step: '4. Power Grid', value: '5 to 7 yrs', sub: 'Turbine wait', detail: 'RBC Capital Markets flags 5 to 7 year wait times for gas power turbines. J.P. Morgan Wealth notes 50 of 51 local US ballot votes restricted data-center builds.' },
  { step: '5. Payback', value: '80% of spend', sub: 'From 1% of firms', detail: 'J.P. Morgan Wealth notes 80% of enterprise AI spending still comes from 1% of companies. RBC Wealth cites McKinsey surveys showing 37% report AI profit gains.' },
];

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
  source,
  rightSlot,
  children,
}: {
  title?: string;
  source?: string;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <figure className="not-prose w-full space-y-4">
      {(title || rightSlot) && (
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {title ? <figcaption className="text-sm font-semibold text-[#37352f]">{title}</figcaption> : <span />}
          {rightSlot}
        </div>
      )}
      <div>{children}</div>
      {source && <p className="text-[11px] text-muted-foreground">Source: {source}</p>}
    </figure>
  );
}

export function Outlooks2027Hub({ data }: { data: Outlooks2027Dataset }) {
  const [activeTab, setActiveTab] = useState<TabId>('summary');
  const [compareMode, setCompareMode] = useState<CompareMode>('all');

  // Summary interactive state
  const [selectedStance, setSelectedStance] = useState<{ dim: StanceDim; bucket: 'Positive' | 'Balanced' | 'Cautious' } | null>(null);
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

  // Sources state
  const [pQuery, setPQuery] = useState('');
  const [pTheme, setPTheme] = useState('All');
  const [pKind, setPKind] = useState<'All' | 'Institutional' | 'Memos'>('All');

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
  }, [unifiedSources, pQuery, pTheme, pKind, categoryFilter, regionFilter, macroFilter, sortBy]);

  const comparedInstitutions = useMemo(
    () => compareSlugs.map((s) => data.institutions.find((i) => i.slug === s)).filter(Boolean) as InstitutionOutlook[],
    [compareSlugs, data.institutions]
  );

  const activeNode = TRANSMISSION_NODES.find((n) => n.id === selectedNodeId) ?? TRANSMISSION_NODES[0];
  const activeSeries = METRIC_SERIES[metricChart];

  const macroQuadrantPoints = useMemo(() => {
    const parseMid = (raw: string | null): number | null => {
      if (!raw) return null;
      const nums = (raw.match(/\d+(?:,\d+)?(?:\.\d+)?/g) ?? []).map((n) => parseFloat(n.replace(/,/g, '')));
      if (nums.length === 0) return null;
      return nums.length >= 2 && /-|to/i.test(raw)
        ? Math.round(((nums[0] + nums[1]) / 2) * 1000) / 1000
        : nums[0];
    };
    return data.institutions
      .map((inst) => {
        const gdp = parseMid(inst.forecasts.usGdp);
        const fed = parseMid(inst.forecasts.fedRate);
        if (gdp === null || fed === null || gdp < 0.5 || gdp > 4.0 || fed < 2.5 || fed > 6.0) return null;
        const quadrant =
          gdp >= 2.2 && fed >= 4.5
            ? 'Stronger growth, higher rates'
            : gdp < 2.2 && fed >= 4.5
              ? 'Slower growth, higher rates'
              : gdp >= 2.2 && fed < 4.5
                ? 'Stronger growth, lower rates'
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

  function resetCompareFilters() {
    setQuery('');
    setCategoryFilter('All');
    setRegionFilter('All');
    setMacroFilter('All');
    setMatrixFilter('any');
  }

  return (
    <div className="w-full pb-8">
      {/* Compact symmetric underline tabs */}
      <div className="mb-6 border-b border-[#e3e3e0]">
        <div role="tablist" aria-label="2027 Outlooks sections" className="flex flex-wrap justify-center gap-x-8 gap-y-1 whitespace-nowrap">
          {([
            ['summary', 'Summary'],
            ['analysis', 'Analysis'],
            ['sources', `Sources (${combinedCount})`],
          ] as [TabId, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                'shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                activeTab === id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-[#37352f]'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ────────────────────────── TAB 1: SUMMARY ────────────────────────── */}
      {activeTab === 'summary' && (
        <article className="space-y-9 text-[15px] leading-[1.7] text-[#37352f]">
          {/* Stances */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight">Institutional stances</h2>
            <p className="text-muted-foreground">
              {macroCounts.pos} of {totalCount} institutions expect growth in 2027, {macroCounts.caut} stay cautious,
              {' '}{macroCounts.bal} are neutral, and none predict a US recession.
            </p>
            <FigureCard>
              <div className="mb-2 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SEMANTIC_POS }} /> Positive / Overweight</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: BLUE_2 }} /> Selective / Neutral</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SEMANTIC_WARN }} /> Cautious / Underweight</span>
                <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: NEUTRAL_BAR }} /> Not stated</span>
              </div>
              <div className="h-[168px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stanceConsensus} layout="vertical" margin={{ top: 0, right: 16, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" />
                    <XAxis type="number" domain={[0, totalCount]} tick={{ fontSize: 11, fill: '#6b6a65' }} />
                    <YAxis type="category" dataKey="label" width={76} tick={{ fontSize: 12, fill: '#37352f' }} interval={0} />
                    <Tooltip contentStyle={{ fontSize: 12, borderColor: '#e3e3e0', borderRadius: 3 }} />
                    <Bar dataKey="Positive" stackId="s" barSize={16} fill={SEMANTIC_POS} fillOpacity={0.8} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Positive' })} />
                    <Bar dataKey="Balanced" name="Selective / Neutral" stackId="s" barSize={16} fill={BLUE_2} fillOpacity={0.75} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Balanced' })} />
                    <Bar dataKey="Cautious" stackId="s" barSize={16} fill={SEMANTIC_WARN} fillOpacity={0.82} isAnimationActive={false} className="cursor-pointer" onClick={(d) => setSelectedStance({ dim: d.key as StanceDim, bucket: 'Cautious' })} />
                    <Bar dataKey="NotStated" name="Not stated" stackId="s" barSize={16} fill={NEUTRAL_BAR} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {selectedStance && (
                <div className="mt-3 border-t border-[#e3e3e0] pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">{selectedStance.dim.toUpperCase()} / {selectedStance.bucket} ({stanceDrilldownFirms.length})</span>
                    <button type="button" onClick={() => setSelectedStance(null)} className="text-primary hover:underline">Close</button>
                  </div>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{stanceDrilldownFirms.map((f) => f.name).join(', ')}</p>
                </div>
              )}
            </FigureCard>
          </section>

          <section className="space-y-3 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Published 2027 targets</h2>
            <FigureCard
              title={activeSeries.title}
              source={activeSeries.source}
              rightSlot={
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(METRIC_SERIES) as MetricChartId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setMetricChart(id)}
                      className={cn(
                        'rounded-[3px] border px-2.5 py-1 text-[11px] font-medium transition-colors',
                        metricChart === id
                          ? 'border-primary bg-primary text-white'
                          : 'border-[#e3e3e0] bg-white text-[#37352f] hover:border-foreground'
                      )}
                    >
                      {METRIC_SERIES[id].label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="overflow-x-auto">
                <div className="h-[440px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activeSeries.rows} layout="vertical" margin={{ top: 0, right: 92, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" />
                    <XAxis type="number" domain={activeSeries.domain} tick={{ fontSize: 11, fill: '#6b6a65' }} />
                    <YAxis type="category" dataKey="firm" width={172} tick={{ fontSize: 11, fill: '#37352f' }} interval={0} />
                    <Tooltip formatter={(v: number) => [activeSeries.unit(v), activeSeries.label]} contentStyle={{ fontSize: 12, borderColor: '#e3e3e0', borderRadius: 3 }} />
                    <Bar dataKey="value" barSize={13} fillOpacity={0.76} isAnimationActive={false}>
                      {activeSeries.rows.map((r, idx) => (
                        <Cell key={r.firm} fill={idx === activeSeries.rows.length - 1 ? BLUE_1 : BLUE_2} />
                      ))}
                      <LabelList dataKey="label" position="right" style={{ fontSize: 11, fill: '#37352f' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
            </FigureCard>

            <div className="overflow-x-auto rounded-[3px] border border-[#e3e3e0]">
              <table className="w-full min-w-[560px] text-left text-xs">
                <thead className="border-b border-[#e3e3e0] bg-[#f8f8f7] text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Region</th>
                    <th className="px-3 py-2 font-semibold">2027 GDP</th>
                    <th className="px-3 py-2 font-semibold">Inflation</th>
                    <th className="px-3 py-2 font-semibold">Central Bank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e3e0]/70">
                  {data.regionalConsensus.map((row) => (
                    <tr key={row.region}>
                      <td className="px-3 py-2 font-semibold whitespace-nowrap">{row.region}</td>
                      <td className="px-3 py-2 tabular-nums whitespace-nowrap">{row.gdpRange}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.inflation}</td>
                      <td className="px-3 py-2 text-muted-foreground">{row.policy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Fed rate and growth split</h2>
            <p className="text-muted-foreground">
              Year-end 2027 Fed funds calls span 4.00% to 5.00% against US GDP forecasts from 1.6% to 3.0%.
            </p>
            <FigureCard
              title="Growth vs. Fed rate quadrants"
              source={`${macroQuadrantPoints.length} institutions publishing both 2027 US real GDP and year-end Fed funds`}
            >
              <div className="mb-2 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground sm:grid-cols-4">
                <span><strong className="text-[#37352f]">Top-left:</strong> Slower growth, higher rates</span>
                <span><strong className="text-[#37352f]">Top-right:</strong> Stronger growth, higher rates</span>
                <span><strong className="text-[#37352f]">Bottom-left:</strong> Slower growth, lower rates</span>
                <span><strong className="text-[#37352f]">Bottom-right:</strong> Stronger growth, lower rates</span>
              </div>
              <div className="overflow-x-auto">
                <div className="h-[290px] w-full min-w-[500px]">
                  <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 18, right: 28, left: 6, bottom: 18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" />
                    <XAxis
                      type="number"
                      dataKey="gdp"
                      name="US GDP"
                      domain={[1.4, 3.2]}
                      tickFormatter={(v) => `${v}%`}
                      tick={{ fontSize: 11, fill: '#6b6a65' }}
                      label={{ value: '2027 US real GDP (%)', position: 'insideBottom', offset: -10, fontSize: 11, fill: '#6b6a65' }}
                    />
                    <YAxis
                      type="number"
                      dataKey="fed"
                      name="Fed funds"
                      domain={[3.8, 5.1]}
                      tickFormatter={(v) => `${Number(v).toFixed(2)}%`}
                      tick={{ fontSize: 11, fill: '#6b6a65' }}
                      width={52}
                    />
                    <ReferenceLine x={2.2} stroke="#c7c6c0" strokeDasharray="4 3" />
                    <ReferenceLine y={4.5} stroke="#c7c6c0" strokeDasharray="4 3" />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const p = payload[0].payload as (typeof macroQuadrantPoints)[number];
                        return (
                          <div className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5 text-xs">
                            <p className="font-bold text-[#37352f]">{p.firm}</p>
                            <p className="text-muted-foreground">US GDP: {p.gdpLabel} · Fed: {p.fedLabel}</p>
                            <p className="text-[11px] text-[#2563eb]">{p.quadrant}</p>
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
                          fill={p.firm === activeScatter?.firm ? '#37352f' : BLUE_1}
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
                          };
                          const label = shortNames[val] ?? val;
                          const below = val === 'Standard Chartered' || val === 'Franklin Templeton';
                          const dx = val === 'Deutsche Bank' ? 6 : 0;
                          const dy = below ? 16 : -9;
                          return (
                            <text
                              x={x + dx}
                              y={y + dy}
                              textAnchor={val === 'Deutsche Bank' ? 'start' : 'middle'}
                              fontSize={10.5}
                              fill="#37352f"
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
              </div>
              {activeScatter && (
                <p className="mt-2.5 min-h-[40px] border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                  <strong>{activeScatter.firm} ({activeScatter.gdpLabel} GDP, {activeScatter.fedLabel} Fed · {activeScatter.quadrant}):</strong>{' '}
                  <span className="text-muted-foreground">{activeScatter.thesis}</span>
                </p>
              )}
            </FigureCard>

            <FigureCard
              title="How 2026 events connect to 2027"
            >
              <div className="overflow-x-auto">
                <svg
                  width="760"
                  height="208"
                  viewBox="0 0 760 208"
                  className="block h-auto w-full min-w-[600px]"
                  role="img"
                  aria-label="2027 macro, credit, and AI transmission diagram"
                >
                  <defs>
                    <marker id="arr-dim" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d0" />
                    </marker>
                    <marker id="arr-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#37352f" />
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
                        stroke={isHot ? '#37352f' : '#e3e3e0'}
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
                        stroke={isHot ? '#37352f' : '#e3e3e0'}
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
                        className="cursor-pointer focus:outline-none focus-visible:[&>rect]:stroke-[#2563eb] focus-visible:[&>rect]:stroke-[2.5]"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedNodeId(node.id); } }}
                      >
                        <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="3" fill={active ? '#f8f8f7' : '#ffffff'} stroke={active ? '#37352f' : '#e3e3e0'} strokeWidth={active ? 1.5 : 1} />
                        <text x={node.x + 12} y={node.y + 24} fontSize="12" fontWeight="700" fill="#37352f" fontFamily="system-ui, sans-serif">{node.label}</text>
                        <text x={node.x + 12} y={node.y + 42} fontSize="11" fill={active ? '#37352f' : '#6b6a65'} fontWeight={active ? '600' : '400'} fontFamily="system-ui, sans-serif">{node.sub}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <p className="mt-2.5 min-h-[64px] border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                <strong>{activeNode.label}:</strong>{' '}
                <span className="text-muted-foreground">{activeNode.summary}</span>{' '}
                <span className="mt-1 block text-[11px] text-muted-foreground">Cited by: {activeNode.firms.join(', ')}</span>
              </p>
            </FigureCard>
          </section>

          <section className="space-y-3 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">AI spending and debt</h2>
            <FigureCard
              title="Five steps from AI spending to returns"
            >
              <div className="overflow-x-auto">
                <svg
                  width="760"
                  height="82"
                  viewBox="0 0 760 82"
                  className="block h-auto w-full min-w-[600px]"
                  role="img"
                  aria-label="Five steps from AI spending to payback"
                >
                  <defs>
                    <marker id="arr-flow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#d4d4d0" />
                    </marker>
                    <marker id="arr-flow-active" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#37352f" />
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
                        stroke={isHot ? '#37352f' : '#e3e3e0'}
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
                        className="cursor-pointer focus:outline-none focus-visible:[&>rect]:stroke-[#2563eb] focus-visible:[&>rect]:stroke-[2.5]"
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFunnelIdx(idx); } }}
                      >
                        <rect
                          x={x}
                          y="7"
                          width="138"
                          height="68"
                          rx="3"
                          fill={active ? '#f8f8f7' : '#ffffff'}
                          stroke={active ? '#37352f' : '#e3e3e0'}
                          strokeWidth={active ? 1.5 : 1}
                        />
                        <text x={x + 12} y="25" fontSize="10" fill="#6b6a65" fontFamily="system-ui, sans-serif">{st.step}</text>
                        <text x={x + 12} y="46" fontSize="14" fontWeight="700" fill="#37352f" fontFamily="system-ui, sans-serif">{st.value}</text>
                        <text x={x + 12} y="63" fontSize="10.5" fill="#6b6a65" fontFamily="system-ui, sans-serif">{st.sub}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>
              <p className="mt-2.5 min-h-[48px] border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                <strong>{AI_FUNNEL_STAGES[selectedFunnelIdx].step}:</strong>{' '}
                <span className="text-muted-foreground">{AI_FUNNEL_STAGES[selectedFunnelIdx].detail}</span>
              </p>
              <button
                type="button"
                onClick={() => setShowAiTable((v) => !v)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                {showAiTable ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {showAiTable ? 'Hide table' : 'Show full table'}
              </button>
              {showAiTable && (
                <div className="mt-3 overflow-x-auto rounded-[3px] border border-[#e3e3e0]">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="border-b border-[#e3e3e0] bg-[#f8f8f7] text-[10px] uppercase tracking-wider text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Institution</th>
                        <th className="px-3 py-2 font-semibold">Metric</th>
                        <th className="px-3 py-2 font-semibold">Figure</th>
                        <th className="px-3 py-2 font-semibold">Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e3e3e0]/70">
                      {data.aiCreditLedger.map((row) => (
                        <tr key={`${row.institution}-${row.metric}`}>
                          <td className="px-3 py-2 font-semibold whitespace-nowrap align-top">{row.institution}</td>
                          <td className="px-3 py-2 text-muted-foreground align-top">{row.metric}</td>
                          <td className="px-3 py-2 font-medium tabular-nums align-top">{row.figure}</td>
                          <td className="px-3 py-2 text-muted-foreground align-top">{row.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </FigureCard>
          </section>

          <section className="space-y-4 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Key 2027 dates</h2>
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
                        active ? 'border-[#37352f]' : 'border-[#e3e3e0] hover:border-[#9ca3af]'
                      )}
                    >
                      <p className="text-[11px] tabular-nums text-muted-foreground">{c.window}</p>
                      <p className="mt-0.5 text-xs font-semibold leading-snug text-[#37352f]">{c.event}</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 min-h-[44px] border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                <strong>{data.calendar2027[selectedCalIdx].window}: {data.calendar2027[selectedCalIdx].event}.</strong>{' '}
                <span className="text-muted-foreground">{data.calendar2027[selectedCalIdx].whyItMatters}</span>
              </p>
            </FigureCard>

            <div className="flex flex-wrap gap-6 pt-2 text-sm font-medium">
              <button type="button" onClick={() => setActiveTab('analysis')} className="text-primary underline-offset-4 hover:underline">
                Open phrase &amp; trend analysis
              </button>
              <button type="button" onClick={() => { setCompareMode('numbers'); setActiveTab('sources'); }} className="text-primary underline-offset-4 hover:underline">
                Open 16-column forecast table
              </button>
              <button type="button" onClick={() => { setCompareMode('all'); setActiveTab('sources'); }} className="text-primary underline-offset-4 hover:underline">
                Browse all {combinedCount} sources
              </button>
            </div>
          </section>
        </article>
      )}

      {/* ────────────────────────── TAB 2: ANALYSIS ────────────────────────── */}
      {activeTab === 'analysis' && (
        <article className="space-y-9 text-[15px] leading-[1.7] text-[#37352f]">
          {/* Most repeated phrases */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold tracking-tight">Most repeated phrases</h2>
            <FigureCard>
              <div className="overflow-x-auto">
                <div className="h-[315px] w-full min-w-[460px]">
                  {ngramRows.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ngramRows} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#6b6a65' }} />
                      <YAxis type="category" dataKey="phrase" width={176} tick={{ fontSize: 11, fill: '#37352f' }} interval={0} />
                      <Tooltip
                        formatter={(v: number, _n, props) => [`${v} sources (${props.payload.mentions} total mentions)`, 'Document count']}
                        contentStyle={{ fontSize: 12, borderColor: '#e3e3e0', borderRadius: 3 }}
                      />
                      <Bar
                        dataKey="docs"
                        barSize={13}
                        fillOpacity={0.8}
                        isAnimationActive={false}
                        className="cursor-pointer"
                        onClick={(d) => setSelectedPhrase(selectedPhrase === d.phrase ? null : String(d.phrase))}
                      >
                        {ngramRows.map((r) => (
                          <Cell key={r.phrase} fill={selectedPhrase === r.phrase ? '#37352f' : BLUE_2} />
                        ))}
                        <LabelList dataKey="docs" position="right" style={{ fontSize: 11, fill: '#37352f' }} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <p className="py-12 text-center text-xs text-muted-foreground">No repeated phrases meet the minimum threshold for this filter.</p>
                )}
                </div>
              </div>
              {activeNgram && (
                <div className="mt-2.5 border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      &ldquo;{activeNgram.phrase}&rdquo; ({activeNgram.docs} sources, {activeNgram.mentions} mentions)
                    </span>
                    <button type="button" onClick={() => setSelectedPhrase(null)} className="text-primary hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeNgram.sources.slice(0, 24).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">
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
          <section className="space-y-3 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Most discussed topics</h2>
            <FigureCard
              title={
                topicViewTab === 'all'
                  ? `All topics (${topicShares.length})`
                  : topicViewTab === 'tech'
                    ? `Technology drivers (${trendGroups.tech.length})`
                    : `Macro & market drivers (${trendGroups.macro.length})`
              }
              rightSlot={
                <div className="flex flex-wrap gap-1.5">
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
                        'rounded-[3px] border px-2.5 py-1 text-[11px] font-medium transition-colors',
                        topicViewTab === id
                          ? 'border-primary bg-primary text-white'
                          : 'border-[#e3e3e0] bg-white text-[#37352f] hover:border-foreground'
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="overflow-x-auto">
                <div className="h-[410px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topicChartRows} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3e3e0" />
                    <XAxis type="number" domain={[0, 40]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#6b6a65' }} />
                    <YAxis type="category" dataKey="name" width={235} tick={{ fontSize: 11, fill: '#37352f' }} interval={0} />
                    <Tooltip
                      cursor={{ fill: '#f8f8f7' }}
                      formatter={(v: number, _n, props) => {
                        const cnt = props.payload.count;
                        return [`${v}% (${cnt} ${cnt === 1 ? 'source' : 'sources'})`, 'Share of outlooks'];
                      }}
                      contentStyle={{ fontSize: 12, borderColor: '#e3e3e0', borderRadius: 3 }}
                    />
                    <Bar
                      dataKey="pct"
                      barSize={13}
                      background={{ fill: '#f4f4f1' }}
                      fillOpacity={0.85}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(d) => setSelectedTopic(selectedTopic === d.name ? null : String(d.name))}
                    >
                      {topicChartRows.map((t) => (
                        <Cell key={t.name} fill={selectedTopic === t.name ? '#37352f' : BLUE_1} />
                      ))}
                      <LabelList dataKey="pct" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fill: '#37352f' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
              {activeTopicRow && (
                <div className="mt-2.5 border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {activeTopicRow.name} ({activeTopicRow.count} of {combinedCount} sources, {activeTopicRow.pct}%)
                    </span>
                    <button type="button" onClick={() => setSelectedTopic(null)} className="text-primary hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeTopicRow.sources.slice(0, 28).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">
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
          <section className="space-y-3 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Topics inside each sector</h2>
            <FigureCard
              title={`${activeSector.label} (${activeSector.totalDocs} sources)`}
              rightSlot={
                <div className="flex flex-wrap gap-1.5">
                  {sectorBreakdowns.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setSelectedSector(sec.id);
                        setSelectedSectorTopic(null);
                      }}
                      className={cn(
                        'rounded-[3px] border px-2.5 py-1 text-[11px] font-medium transition-colors',
                        selectedSector === sec.id
                          ? 'border-primary bg-primary text-white'
                          : 'border-[#e3e3e0] bg-white text-[#37352f] hover:border-foreground'
                      )}
                    >
                      {sec.label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="overflow-x-auto">
                <div className="h-[296px] w-full min-w-[540px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeSector.topics} layout="vertical" margin={{ top: 0, right: 48, left: 6, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e3e3e0" />
                    <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11, fill: '#6b6a65' }} />
                    <YAxis type="category" dataKey="topic" width={235} tick={{ fontSize: 11, fill: '#37352f' }} interval={0} />
                    <Tooltip
                      cursor={{ fill: '#f8f8f7' }}
                      formatter={(v: number, _n, props) => {
                        const cnt = props.payload.count;
                        return [`${v}% (${cnt} ${cnt === 1 ? 'source' : 'sources'})`, 'Share in sector'];
                      }}
                      contentStyle={{ fontSize: 12, borderColor: '#e3e3e0', borderRadius: 3 }}
                    />
                    <Bar
                      dataKey="pct"
                      barSize={14}
                      background={{ fill: '#f4f4f1' }}
                      fillOpacity={0.85}
                      isAnimationActive={false}
                      className="cursor-pointer"
                      onClick={(d) => setSelectedSectorTopic(selectedSectorTopic === d.topic ? null : String(d.topic))}
                    >
                      {activeSector.topics.map((t) => (
                        <Cell key={t.topic} fill={selectedSectorTopic === t.topic ? '#37352f' : BLUE_1} />
                      ))}
                      <LabelList dataKey="pct" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fill: '#37352f' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                </div>
              </div>
              {activeSectorTopic && (
                <div className="mt-2.5 border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold">
                      {activeSectorTopic.topic} ({activeSectorTopic.count} of {activeSector.totalDocs} {activeSector.label} sources, {activeSectorTopic.pct}%)
                    </span>
                    <button type="button" onClick={() => setSelectedSectorTopic(null)} className="text-primary hover:underline">Close</button>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    {activeSectorTopic.sources.slice(0, 28).map((s) => (
                      <a key={`${s.name}-${s.url}`} href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary hover:underline">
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
          <section className="space-y-3 border-t border-[#e3e3e0] pt-7">
            <h2 className="text-lg font-bold tracking-tight">Forecast spread statistics</h2>
            <p className="text-muted-foreground">
              Blue bars mark the middle 50% (IQR); vertical ticks mark the median.
            </p>
            <div className="divide-y divide-[#e3e3e0]/70 border-y border-[#e3e3e0]">
              {numericStats.map((s) => {
                const span = s.max - s.min || 1;
                const q1Pct = ((s.q1 - s.min) / span) * 100;
                const iqrPct = Math.max(((s.q3 - s.q1) / span) * 100, 2);
                const medPct = ((s.median - s.min) / span) * 100;
                return (
                  <div key={s.label} className="grid grid-cols-1 gap-3 py-3 text-xs md:grid-cols-[185px_1fr_270px] md:items-center md:gap-5">
                    <div>
                      <p className="font-semibold text-[#37352f]">{s.label}</p>
                      <p className="text-[11px] text-muted-foreground">{s.n} sources</p>
                    </div>
                    <div className="space-y-0.5">
                      <div className="relative h-4 w-full">
                        <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-[#c7c6c0]" />
                        <div className="absolute left-0 top-1/2 h-2.5 w-px -translate-y-1/2 bg-[#6b6a65]" />
                        <div className="absolute right-0 top-1/2 h-2.5 w-px -translate-y-1/2 bg-[#6b6a65]" />
                        <div
                          className="absolute top-1/2 h-2.5 -translate-y-1/2 rounded-[2px]"
                          style={{ left: `${q1Pct}%`, width: `${iqrPct}%`, backgroundColor: BLUE_2, opacity: 0.72 }}
                        />
                        <div
                          className="absolute top-1/2 h-3.5 w-0.5 -translate-x-1/2 -translate-y-1/2 bg-[#37352f]"
                          style={{ left: `${medPct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
                        <span>{s.fmt(s.min)}</span>
                        <span>{s.fmt(s.max)}</span>
                      </div>
                    </div>
                    <div className="space-y-0.5 text-[11px] tabular-nums text-muted-foreground">
                      <p>Median <strong className="text-[#37352f]">{s.fmt(s.median)}</strong> · Mean <strong className="text-[#37352f]">{s.fmt(s.mean)}</strong></p>
                      <p><span className="whitespace-nowrap">Middle 50%:</span> <strong className="font-medium text-[#37352f]">{s.fmt(s.q1)} to {s.fmt(s.q3)}</strong></p>
                      {s.note && <p className="text-[10.5px] leading-snug text-muted-foreground/85">{s.note}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive theme connection map + regional stance strips */}
          <section className="space-y-9 border-t border-[#e3e3e0] pt-7">
            <div className="space-y-3">
              <h2 className="text-lg font-bold tracking-tight">How themes connect</h2>
              <p className="text-muted-foreground">
                Links show 5+ shared topics across {combinedCount} outlooks.
              </p>
              <FigureCard>
                <div className="overflow-x-auto">
                  <svg
                    width="760"
                    height="264"
                    viewBox="0 0 760 264"
                    className="block h-auto w-full min-w-[600px]"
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
                          stroke={isHot ? '#2563eb' : '#e3e3e0'}
                          strokeOpacity={isHot ? 0.8 : 0.75}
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
                          className="cursor-pointer focus:outline-none focus-visible:[&>circle]:stroke-[#2563eb] focus-visible:[&>circle]:stroke-[3]"
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedThemeNode(node.id); } }}
                        >
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={active ? 8.5 : linked ? 6.5 : 5.5}
                            fill={active ? '#37352f' : linked ? '#2563eb' : '#ffffff'}
                            stroke={active ? '#37352f' : linked ? '#2563eb' : '#9ca3af'}
                            strokeWidth="1.5"
                          />
                          <text
                            x={node.lx}
                            y={node.ly}
                            textAnchor={node.align}
                            fontSize="11.5"
                            fontWeight={active ? '700' : linked ? '600' : '400'}
                            fill={active ? '#37352f' : linked ? '#37352f' : '#6b6a65'}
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
                  <div className="mt-2.5 min-h-[76px] border-t border-[#e3e3e0] pt-2.5 text-xs leading-relaxed">
                    <p className="font-bold text-[#37352f]">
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
            </div>

            <div className="space-y-3 border-t border-[#e3e3e0] pt-7">
              <h2 className="text-lg font-bold tracking-tight">Macro tone by region</h2>
              <FigureCard>
                <div className="mb-2 flex flex-wrap gap-4 text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SEMANTIC_POS }} /> Positive</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: BLUE_2 }} /> Neutral</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-[2px]" style={{ background: SEMANTIC_WARN }} /> Cautious</span>
                </div>
                <div className="divide-y divide-[#e3e3e0]/60 border-y border-[#e3e3e0]">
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
                          active ? 'bg-[#f8f8f7] font-semibold' : 'hover:bg-[#f8f8f7]/60'
                        )}
                      >
                        <span className="truncate">{r.region}</span>
                        <div className="flex h-3 w-full overflow-hidden rounded-[2px] bg-[#f3f3f1]">
                          {posW > 0 && <span style={{ width: `${posW}%`, backgroundColor: SEMANTIC_POS, opacity: 0.8 }} />}
                          {neutW > 0 && <span style={{ width: `${neutW}%`, backgroundColor: BLUE_2, opacity: 0.78 }} />}
                          {cautW > 0 && <span style={{ width: `${cautW}%`, backgroundColor: SEMANTIC_WARN, opacity: 0.85 }} />}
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
                    <strong className="text-[#37352f]">{activeRegionRow.region} ({activeRegionRow.total} reports):</strong>{' '}
                    {activeRegionRow.positive} positive ({activeRegionRow.posPct}%), {activeRegionRow.neutral} neutral, and {activeRegionRow.cautious} cautious.
                  </p>
                )}
              </FigureCard>
            </div>
          </section>
        </article>
      )}

      {/* ────────────────────────── TAB 3: SOURCES (207) ────────────────────────── */}
      {activeTab === 'sources' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-[3px] border border-[#e3e3e0] bg-white text-xs">
              {([
                ['all', `All Sources (${combinedCount})`],
                ['numbers', `Forecast Table (${totalCount})`],
              ] as const).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setCompareMode(mode)}
                  className={cn('px-3 py-2 font-medium', compareMode === mode ? 'bg-primary text-white' : 'text-[#37352f] hover:bg-[#fafaf9]')}
                >
                  {label}
                </button>
              ))}
            </div>
            {compareMode === 'numbers' && (
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#e3e3e0] bg-white px-3 py-2 text-xs font-medium text-[#37352f] hover:border-foreground"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            )}
          </div>

          {compareMode === 'numbers' && (
          <div className="space-y-3 rounded-[3px] border border-[#e3e3e0] bg-white p-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search source, risk, or keyword..."
                  className="w-full rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All types' : c}</option>)}
              </select>
              <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                {regions.map((r) => <option key={r} value={r}>{r === 'All' ? 'All regions' : r}</option>)}
              </select>
              <div className="flex flex-wrap gap-3 pl-2">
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
                      'border-b-2 pb-0.5 font-medium',
                      matrixFilter === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-[#37352f]'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <span className="ml-auto text-muted-foreground">
                <strong className="text-[#37352f]">{filteredInstitutions.length}</strong> shown
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetCompareFilters}
                    className="ml-2 text-primary hover:underline"
                  >
                    Reset
                  </button>
                )}
              </span>
            </div>
          </div>
          )}

          {compareMode === 'numbers' && (filteredInstitutions.length === 0 ? (
            <div className="rounded-[3px] border border-[#e3e3e0] bg-white p-8 text-center text-sm text-muted-foreground">
              No matching sources.{' '}
              <button type="button" onClick={resetCompareFilters} className="font-medium text-primary hover:underline">
                Reset filters
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-[11px] text-muted-foreground">
                CPI = inflation · Fed = US policy rate · ECB = European Central Bank rate · 10Y UST = 10-year US Treasury yield · EPS = earnings per share · - = not published.
              </p>
              <div className="overflow-x-auto rounded-[3px] border border-[#e3e3e0] bg-white">
              <table className="w-full min-w-[1150px] text-left text-xs">
                <thead className="border-b border-[#e3e3e0] bg-[#f8f8f7] text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="sticky left-0 bg-[#f8f8f7] px-3 py-2.5 font-semibold">Institution</th>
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
                <tbody className="divide-y divide-[#e3e3e0]/70">
                  {filteredInstitutions.map((i) => (
                    <tr key={i.slug} className="hover:bg-[#f8f8f7]/70">
                      <td className="sticky left-0 bg-white px-3 py-2 font-semibold whitespace-nowrap">
                        <a href={i.url} target="_blank" rel="noopener noreferrer" className="text-[#37352f] hover:text-primary hover:underline">{i.name}</a>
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
        </div>
      )}

      {activeTab === 'sources' && compareMode === 'all' && (
        <div className="mt-5 space-y-6 text-[15px] leading-[1.65] text-[#37352f]">
          <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
            <section className="flex flex-col space-y-2">
              <h2 className="text-sm font-bold">Where they agree</h2>
              <div className="flex flex-1 flex-col justify-between divide-y divide-[#e3e3e0] rounded-[3px] border border-[#e3e3e0] bg-white">
                {data.xPredictions.consensus.map((item) => (
                  <div key={item.title} className="space-y-0.5 p-3 text-xs leading-relaxed">
                    <p className="font-bold text-[#37352f]">{item.title}</p>
                    <p className="text-muted-foreground">{item.summary}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className="flex flex-col space-y-2">
              <h2 className="text-sm font-bold">Where they split</h2>
              <div className="flex flex-1 flex-col justify-between divide-y divide-[#e3e3e0] rounded-[3px] border border-[#e3e3e0] bg-white">
                {data.xPredictions.splits.map((s) => (
                  <div key={s.topic} className="space-y-0.5 p-3 text-xs leading-relaxed">
                    <p className="font-bold text-[#37352f]">{s.topic}</p>
                    <p className="text-muted-foreground"><strong className="text-[#157a55]">Faster:</strong> {s.bullSide}</p>
                    <p className="text-muted-foreground"><strong style={{ color: SEMANTIC_NEG }}>Slower:</strong> {s.cautiousSide}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold">Sources ({filteredPrimary.length})</h2>
              <div className="flex flex-wrap gap-2 text-xs">
                <div className="inline-flex rounded-[3px] border border-[#e3e3e0] bg-white">
                  {([
                    ['All', 'All'],
                    ['Institutional', 'Institutional'],
                    ['Memos', 'Investors & Founders'],
                  ] as const).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setPKind(k)}
                      className={cn('px-2.5 py-1.5 font-medium', pKind === k ? 'bg-primary text-white' : 'text-[#37352f] hover:bg-[#fafaf9]')}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="search"
                  value={pQuery}
                  onChange={(e) => setPQuery(e.target.value)}
                  placeholder="Search sources..."
                  className="w-40 rounded-[3px] border border-[#e3e3e0] bg-white px-3 py-1.5 outline-none focus:border-primary sm:w-44"
                />
                <select
                  value={pTheme}
                  onChange={(e) => setPTheme(e.target.value)}
                  aria-label="Filter by topic"
                  className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5 outline-none focus:border-primary"
                >
                  <option value="All">All topics</option>
                  {data.xPredictions.themeBreakdown.length > 0 && topicShares.map((t) => (
                    <option key={t.topic} value={t.topic}>
                      {t.topic} ({t.count})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {pKind === 'Institutional' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select aria-label="Category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                  {categories.map((c) => <option key={c} value={c}>{c === 'All' ? 'All types' : c}</option>)}
                </select>
                <select aria-label="Region" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                  {regions.map((r) => <option key={r} value={r}>{r === 'All' ? 'All regions' : r}</option>)}
                </select>
                <select aria-label="Macro stance" value={macroFilter} onChange={(e) => setMacroFilter(e.target.value)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                  <option value="All">All macro</option>
                  <option value="Bullish">Bullish</option>
                  <option value="Constructive">Constructive</option>
                  <option value="Neutral">Neutral</option>
                  <option value="Cautious">Cautious</option>
                </select>
                <select aria-label="Sort" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)} className="rounded-[3px] border border-[#e3e3e0] bg-white px-2.5 py-1.5">
                  <option value="name">Sort: A to Z</option>
                  <option value="sp500">Highest S&amp;P target</option>
                  <option value="forecasts">Most numbers</option>
                </select>
              </div>
            )}

            {filteredPrimary.length === 0 ? (
              <div className="rounded-[3px] border border-[#e3e3e0] bg-white p-8 text-center text-sm text-muted-foreground">
                No matching sources.{' '}
                <button
                  type="button"
                  onClick={() => { setPQuery(''); setPKind('All'); setPTheme('All'); resetCompareFilters(); }}
                  className="font-medium text-primary hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
            <div className="divide-y divide-[#e3e3e0] rounded-[3px] border border-[#e3e3e0] bg-white">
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
                    <article key={item.key} className={cn('space-y-2 p-4', selected && 'bg-[#f8f8f7]')}>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[#37352f]">
                            {inst.name}{' '}
                            <span className="text-xs font-normal text-muted-foreground">· {inst.category} · {inst.region}</span>
                          </p>
                          <p className="text-[11px] text-muted-foreground">{item.sourceTitle}</p>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground hover:text-[#37352f]">
                            <input type="checkbox" checked={selected} onChange={() => toggleCompare(inst.slug)} className="h-3.5 w-3.5 accent-primary" />
                            Compare
                          </label>
                          <a href={inst.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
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
                      <p className="text-sm leading-relaxed text-[#37352f]/90">{inst.headlineThesis}</p>
                      {chips.length > 0 && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums">
                          {chips.map(([k, v]) => (
                            <span key={k}><span className="text-muted-foreground">{k}:</span> <strong>{v}</strong></span>
                          ))}
                        </div>
                      )}
                      {expanded && (
                        <div className="mt-2 space-y-3 border-t border-[#e3e3e0]/70 pt-3 text-xs leading-relaxed">
                          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Key Calls</p>
                              <ul className="list-disc space-y-1 pl-4 text-[#37352f]/90">
                                {inst.keyCalls.map((c, idx) => <li key={idx}>{c}</li>)}
                              </ul>
                            </div>
                            <div>
                              <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Top Risks</p>
                              <ul className="list-disc space-y-1 pl-4 text-[#37352f]/90">
                                {inst.topRisks.map((r, idx) => <li key={idx}>{r}</li>)}
                              </ul>
                            </div>
                          </div>
                          {inst.notableQuote && (
                            <blockquote className="border-l border-[#d4d4d0] pl-3 italic text-[#37352f]/80">
                              &ldquo;{inst.notableQuote}&rdquo;
                            </blockquote>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleExpand(inst.slug)}
                        className="inline-flex items-center gap-1 pt-0.5 text-xs font-medium text-primary hover:underline"
                      >
                        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                        {expanded ? 'Hide details' : 'Read key calls & risks'}
                      </button>
                    </article>
                  );
                }
                return (
                <article key={item.key} className="space-y-1 p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-bold text-[#37352f]">
                      {item.name}{' '}
                      <span className="text-xs font-normal text-muted-foreground">· {item.sub}</span>
                    </p>
                    <span className="text-[11px] text-muted-foreground">{item.kindLabel}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-[#37352f]/90">{item.text}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] text-muted-foreground">
                    <span>{item.tag}</span>
                    <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-medium text-primary hover:underline">
                      {item.sourceTitle} <MoveUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </article>
                );
              })}
            </div>
            )}
          </section>
        </div>
      )}

      {/* Sticky bottom bar when comparing firms */}
      {compareSlugs.length > 0 && !showCompare && (
        <div className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-[3px] border border-[#37352f] bg-white px-4 py-2 text-xs">
          <span><strong>{compareSlugs.length}/4</strong> selected</span>
          <button
            type="button"
            onClick={() => setShowCompare(true)}
            className="rounded-[3px] bg-primary px-3 py-1 font-medium text-white"
          >
            Compare side-by-side
          </button>
          <button
            type="button"
            onClick={() => setCompareSlugs([])}
            className="text-muted-foreground hover:text-[#37352f]"
          >
            Clear
          </button>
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
            className="max-h-[85vh] w-full max-w-5xl overflow-auto rounded-[3px] border border-[#e3e3e0] bg-white p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e3e3e0] pb-3">
              <h2 className="text-base font-bold">Comparison ({comparedInstitutions.length})</h2>
              <button type="button" onClick={() => setShowCompare(false)} aria-label="Close" className="p-1 text-muted-foreground hover:text-[#37352f]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e3e3e0]">
                    <th className="w-28 py-2 pr-3 font-semibold text-muted-foreground">Metric</th>
                    {comparedInstitutions.map((i) => (
                      <th key={i.slug} className="min-w-[180px] px-3 py-2 font-bold">{i.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e3e3e0]/70">
                  {[
                    ['Macro', (i: InstitutionOutlook) => i.stance.macro],
                    ['Equities', (i: InstitutionOutlook) => i.stance.equities],
                    ['Bonds', (i: InstitutionOutlook) => i.stance.bonds],
                    ['AI View', (i: InstitutionOutlook) => i.stance.ai],
                    ['US GDP', (i: InstitutionOutlook) => i.forecasts.usGdp ?? '-'],
                    ['China GDP', (i: InstitutionOutlook) => i.forecasts.chinaGdp ?? '-'],
                    ['India GDP', (i: InstitutionOutlook) => i.forecasts.indiaGdp ?? '-'],
                    ['US CPI', (i: InstitutionOutlook) => i.forecasts.usInflation ?? '-'],
                    ['Fed Rate', (i: InstitutionOutlook) => i.forecasts.fedRate ?? '-'],
                    ['10Y UST', (i: InstitutionOutlook) => i.forecasts.us10y ?? '-'],
                    ['S&P 500', (i: InstitutionOutlook) => String(i.forecasts.sp500 ?? '-')],
                    ['Gold', (i: InstitutionOutlook) => i.forecasts.gold ?? '-'],
                    ['Oil', (i: InstitutionOutlook) => i.forecasts.oil ?? '-'],
                    ['AI Capex', (i: InstitutionOutlook) => i.forecasts.aiCapex ?? '-'],
                    ['View', (i: InstitutionOutlook) => i.headlineThesis],
                  ].map(([label, fn]) => (
                    <tr key={label as string}>
                      <td className="py-2 pr-3 align-top font-medium text-muted-foreground">{label as string}</td>
                      {comparedInstitutions.map((i) => (
                        <td key={i.slug} className="px-3 py-2 align-top">{(fn as (x: InstitutionOutlook) => string)(i)}</td>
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
