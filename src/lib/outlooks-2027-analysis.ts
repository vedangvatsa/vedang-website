import type { InstitutionOutlook, PrimaryOutlook } from '@/components/outlooks-2027-hub';

export type CorpusScope = 'all' | 'institutional' | 'investors';

export interface NgramRow {
  phrase: string;
  docs: number;
  mentions: number;
  sources: { name: string; url: string; kind: 'Institutional' | 'Investor / Analyst' }[];
}

export interface NumericStatRow {
  label: string;
  unit: string;
  n: number;
  min: number;
  q1: number;
  median: number;
  mean: number;
  q3: number;
  max: number;
  fmt: (v: number) => string;
  note?: string;
}

export interface TopicShareRow {
  topic: string;
  count: number;
  pct: number;
  sources: { name: string; url: string }[];
}

export interface CoOccurrenceRow {
  pair: string;
  count: number;
  pct: number;
  sample: string[];
}

export interface RegionStanceRow {
  region: string;
  total: number;
  positive: number;
  neutral: number;
  cautious: number;
  posPct: number;
}

export interface ThemeGraphNode {
  id: string;
  label: string;
  count: number;
  x: number;
  y: number;
  align: 'start' | 'middle' | 'end';
  lx: number;
  ly: number;
}

export interface ThemeGraphEdge {
  from: string;
  to: string;
  count: number;
  sample: string[];
}

export interface ThemeGraph {
  nodes: ThemeGraphNode[];
  edges: ThemeGraphEdge[];
  maxEdge: number;
}

export interface TrendBreakdownRow {
  trend: string;
  docs: number;
  pct: number;
  examples: string[];
  sources: { name: string; url: string }[];
}

export interface SectorTopicRow {
  topic: string;
  count: number;
  pct: number;
  sources: { name: string; url: string }[];
}

export interface SectorBreakdown {
  id: 'ai' | 'macro' | 'crypto' | 'quantum' | 'cyber' | 'energy_space';
  label: string;
  totalDocs: number;
  topics: SectorTopicRow[];
}

const STOPWORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'from', 'into', 'over', 'more', 'than', 'this', 'are', 'was', 'were',
  'will', 'its', 'their', 'they', 'them', 'but', 'not', 'can', 'may', 'has', 'have', 'had', 'been', 'being',
  'also', 'about', 'such', 'when', 'where', 'which', 'while', 'who', 'what', 'both', 'most', 'some', 'other',
  'only', 'just', 'even', 'still', 'very', 'much', 'many', 'each', 'between', 'through', 'under', 'across',
  'around', 'after', 'before', 'during', 'against', 'toward', 'towards', 'near', 'next', 'year', 'years',
  '2026', '2027', '2028', '2029', '2030', '2024', '2025', '2020', '2030s', 'new', 'high', 'higher', 'low',
  'lower', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'to', 'in', 'on',
  'of', 'as', 'by', 'is', 'at', 'or', 'an', 'be', 'it', 'no', 'so', 'do', 'we', 'if', 'up', 'vs', 'ex', 'per',
  'via', 'non', 'all', 'any', 'now', 'own', 'our', 'his', 'her', 'out', 'off', 'too', 'yet', 'end', 'mid',
  'late', 'early', 'top', 'big', 'large', 'major', 'broad', 'broader', 'global', 'us', 'uk', 'eu', 'pct',
  'bps', 'bp', 'yoy', 'avg', 'est', 'outlook', 'outlooks', 'report', 'reports', 'expects', 'expect', 'expected',
  'expectations', 'projects', 'project', 'projected', 'forecasts', 'forecast', 'forecasted', 'sees', 'see',
  'says', 'say', 'said', 'flags', 'flag', 'warns', 'warn', 'notes', 'note', 'calls', 'call', 'views', 'view',
  'citing', 'cited', 'cites', 'remain', 'remains', 'stay', 'stays', 'keeps', 'keep', 'likely', 'could',
  'would', 'should', 'does', 'did', 'well', 'get', 'gets', 'make', 'makes', 'made', 'set', 'sets', 'put',
  'puts', 'take', 'takes', 'rise', 'rises', 'rising', 'fall', 'falls', 'falling', 'grow', 'grows', 'growing',
  'slow', 'slows', 'slowing', 'cool', 'cools', 'cooling', 'hold', 'holds', 'push', 'pushes', 'pull', 'pulls',
  'run', 'runs', 'running', 'move', 'moves', 'moving', 'turn', 'turns', 'turning', 'lead', 'leads', 'leading',
  'face', 'faces', 'facing', 'based', 'like', 'because', 'despite', 'though', 'without', 'within', 'along',
  'until', 'since', 'above', 'below', 'beyond', 'past', 'prior', 'real', 'total', 'net', 'key', 'main',
  'core', 'first', 'second', 'third', 'fourth', 'percent', 'points', 'point', 'level', 'levels', 'pace',
  'path', 'term', 'long', 'short', 'single', 'number', 'numbers', 'rather', 'instead', 'less', 'least', 'far',
  'whose', 'already', 'whether', 'however', 'meanwhile', 'mostly', 'largely', 'strongly', 'sharply',
  'modestly', 'slightly', 'gradually', 'steeply', 'clearly', 'heavily', 'directly', 'increasingly',
  'broadly', 'focus', 'focuses', 'focused', 'highlight', 'highlights', 'tracked', 'tracks', 'models',
  'model', 'favor', 'favors', 'favored', 'prefer', 'prefers', 'target', 'targets', 'range', 'ranges',
  'base', 'case', 'cases', 'back', 'side', 'part', 'parts', 'time', 'times', 'way', 'ways', 'need', 'needs',
  'given', 'drive', 'drives', 'driven', 'support', 'supports', 'supported', 'help', 'helps', 'limit',
  'limits', 'limited', 'weigh', 'weighs', 'hit', 'hits', 'reach', 'reaches', 'reaching', 'leave', 'leaves',
  'become', 'becomes', 'becoming', 'come', 'comes', 'coming', 'go', 'goes', 'going', 'start', 'starts',
  'starting', 'ends', 'line', 'lines', 'area', 'areas', 'room', 'place', 'step', 'steps', 'mark', 'marks',
  'build', 'builds', 'building', 'built', 'use', 'uses', 'used', 'using', 'work', 'works', 'working',
  'show', 'shows', 'showing', 'find', 'finds', 'mean', 'means', 'tell', 'tells', 'give', 'gives', 'look',
  'looks', 'looking', 'seem', 'seems', 'think', 'thinks', 'believe', 'believes', 'predict', 'predicts',
  'predicted', 'argues', 'argue', 'risk', 'risks', 'firm', 'firms', 'source', 'sources', 'memo', 'memos',
  'annual', 'quarterly', 'monthly', 'full', 'half', 'quarter', 'months', 'month', 'days', 'day', 'hours',
  'hour', 'q1', 'q2', 'q3', 'q4', 'h1', 'h2', 'fomc', 'sep', 'bn', 'tn', 'mn', 'trillion', 'billion',
  'million', 'backed', 'while', 'even', 'into', 'here', 'there', 'from', 'more', 'most', 'very', 'well',
  'really', 'actually', 'surveyed', 'list', 'lists', 'listed', 'alongside', 'ahead', 'behind', 'away',
  'back', 'still', 'again', 'once', 'every', 'self', 'multi', 'non', 'pre', 'sub', 're', 'co', 'de',
  'fy27', 'fy28', 'ytd', 'eoy', 'sp', 'jp', 'gr', 'wm', 'am', 'pb', 'ssga', 'bnpp', 'gs', 'db', 'ms',
  'fails', 'fail', 'making', 'feel', 'taking', 'getting', 'keeping', 'moving', 'going', 'coming', 'looking',
  'setting', 'turning', 'bringing', 'leaving', 'putting', 'giving', 'seeing', 'saying', 'finding', 'using',
  'prediction', 'predictions', 'trend', 'trends', 'guide', 'takeaways', 'perspectives', 'questions', 'thoughts',
  'things', 'matter', 'matters', 'things', 'look', 'looks', 'beyond', 'next', 'toward', 'ahead', 'mean', 'does',
  'will', 'why', 'how', 'who', 'here', 'what', 'when', 'where', 'deepwater', 'fintech', 'vc', 'vcs', 'investor',
  'investors', 'founders', 'founder', 'leaders', 'leader', 'experts', 'analyst', 'analysts', 'teams', 'team',
  'enterprise', 'enterprises', 'company', 'companies', 'business', 'industry', 'market', 'markets',
]);

const SKIP_PHRASES = new Set([
  'jp morgan', 'wells fargo', 'standard chartered', 'deutsche bank', 'merrill lynch', 'morgan stanley',
  'goldman sachs', 'credit agricole', 'danske bank', 'abn amro', 'bny mellon', 'state street',
  'bank of america', 'asset management', 'wealth management', 'private bank', 'federal reserve',
  'united states', 'year end', 'sp500 eps', 'gdp growth in', 'gdp growth to', 'gdp growth at',
  'central banks to', 'central banks in', 'in backed by', 'capex fails to', 'an ai capex',
  'real gdp growth', 'real gdp grows', 'ai vertical frontier', 'predictions for ai', 'ai data',
]);

const PLURAL_MAP: Record<string, string> = {
  agents: 'agent',
  centers: 'center',
  rates: 'rate',
  yields: 'yield',
  bonds: 'bond',
  deficits: 'deficit',
  chips: 'chip',
  gpus: 'gpu',
  robots: 'robot',
  stablecoins: 'stablecoin',
  startups: 'startup',
  models: 'model',
  attacks: 'attack',
  banks: 'bank',
  jobs: 'job',
  tokens: 'token',
  spreads: 'spread',
  shocks: 'shock',
  budgets: 'budget',
  tariffs: 'tariff',
  hikes: 'hike',
  cuts: 'cut',
};

function normalizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/s&p\s*500/g, 'sp500')
    .replace(/s&p/g, 'sp500')
    .replace(/u\.s\./g, 'us')
    .replace(/j\.p\./g, 'jp')
    .replace(/ai-driven|ai-related|ai-enabled|ai-powered/g, 'ai')
    .replace(/ai-native/g, 'ai native')
    .replace(/open-weight/g, 'open weight')
    .replace(/post-quantum/g, 'post quantum')
    .replace(/data-center/g, 'data center')
    .replace(/mega-cap/g, 'mega cap')
    .replace(/multi-agent/g, 'multi agent')
    .replace(/human-in-the-loop/g, 'human loop')
    .replace(/higher-for-longer/g, 'higher for longer')
    .replace(/debt-funded/g, 'debt funded')
    .replace(/power-grid/g, 'power grid');

  const raw = cleaned.match(/[a-z][a-z0-9']*/g) ?? [];
  const out: string[] = [];
  for (const tok of raw) {
    let t = tok.replace(/^'+|'+$/g, '');
    if (t.endsWith("'s")) t = t.slice(0, -2);
    if (t.length <= 1 || /^\d+$/.test(t)) continue;
    t = PLURAL_MAP[t] ?? t;
    out.push(t);
  }
  return out;
}

interface CorpusDoc {
  name: string;
  url: string;
  kind: 'Institutional' | 'Investor / Analyst';
  text: string;
}

function buildDocs(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[],
  scope: CorpusScope
): CorpusDoc[] {
  const docs: CorpusDoc[] = [];
  if (scope === 'all' || scope === 'institutional') {
    for (const i of institutions) {
      docs.push({
        name: i.name,
        url: i.url,
        kind: 'Institutional',
        text: [i.headlineThesis, ...i.keyCalls, ...i.topRisks].join(' '),
      });
    }
  }
  if (scope === 'all' || scope === 'investors') {
    for (const p of investors) {
      docs.push({
        name: p.author,
        url: p.sourceUrl,
        kind: 'Investor / Analyst',
        text: [p.sourceTitle, p.text].join(' '),
      });
    }
  }
  return docs;
}

export function computeNgrams(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[],
  scope: CorpusScope,
  n: 1 | 2 | 3,
  topK = 15
): NgramRow[] {
  const docs = buildDocs(institutions, investors, scope);
  const df = new Map<string, { docs: CorpusDoc[]; mentions: number }>();

  for (const doc of docs) {
    const tokens = normalizeText(doc.text);
    const seen = new Set<string>();

    if (n === 1) {
      for (const t of tokens) {
        if (STOPWORDS.has(t) || t.length < 2) continue;
        let entry = df.get(t);
        if (!entry) {
          entry = { docs: [], mentions: 0 };
          df.set(t, entry);
        }
        entry.mentions += 1;
        if (!seen.has(t)) {
          seen.add(t);
          entry.docs.push(doc);
        }
      }
    } else {
      for (let idx = 0; idx <= tokens.length - n; idx++) {
        const gram = tokens.slice(idx, idx + n);
        if (new Set(gram).size < n) continue;

        let valid = true;
        if (n === 2) {
          if (STOPWORDS.has(gram[0]) || STOPWORDS.has(gram[1])) valid = false;
        } else {
          const midAllow = gram[1] === 'of' || gram[1] === 'for' || gram[1] === 'on';
          if (STOPWORDS.has(gram[0]) || STOPWORDS.has(gram[2])) valid = false;
          if (!midAllow && STOPWORDS.has(gram[1])) valid = false;
        }
        if (!valid) continue;

        const phrase = gram.join(' ');
        if (SKIP_PHRASES.has(phrase)) continue;

        let entry = df.get(phrase);
        if (!entry) {
          entry = { docs: [], mentions: 0 };
          df.set(phrase, entry);
        }
        entry.mentions += 1;
        if (!seen.has(phrase)) {
          seen.add(phrase);
          entry.docs.push(doc);
        }
      }
    }
  }

  return Array.from(df.entries())
    .filter(([, v]) => (n === 3 ? v.docs.length >= 2 : v.docs.length >= 2))
    .sort((a, b) => b[1].docs.length - a[1].docs.length || b[1].mentions - a[1].mentions || a[0].localeCompare(b[0]))
    .slice(0, topK)
    .map(([phrase, v]) => ({
      phrase,
      docs: v.docs.length,
      mentions: v.mentions,
      sources: v.docs.map((d) => ({ name: d.name, url: d.url, kind: d.kind })),
    }));
}

function quantile(sorted: number[], p: number): number {
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function statsFor(
  label: string,
  unit: string,
  vals: number[],
  fmt: (v: number) => string,
  note?: string
): NumericStatRow {
  const sorted = [...vals].sort((a, b) => a - b);
  const mean = sorted.reduce((a, b) => a + b, 0) / sorted.length;
  return {
    label,
    unit,
    n: sorted.length,
    min: sorted[0],
    q1: quantile(sorted, 0.25),
    median: quantile(sorted, 0.5),
    mean,
    q3: quantile(sorted, 0.75),
    max: sorted[sorted.length - 1],
    fmt,
    note,
  };
}

export function computeNumericStats(): NumericStatRow[] {
  // Exact values matching our verified 109-source charts (midpoint for ranges)
  return [
    statsFor(
      'S&P 500 year-end 2027',
      'index',
      [7600, 7800, 7900, 8200, 8200, 8200, 8200, 8200, 8300, 8300, 8300, 8350, 8400, 8500, 8500, 8550, 8600, 8700, 8900],
      (v) => Math.round(v).toLocaleString(),
      'Low: Franklin Templeton · High: Fundstrat'
    ),
    statsFor(
      'US real GDP 2027',
      '%',
      [1.6, 1.8, 2.0, 2.0, 2.0, 2.0, 2.0, 2.1, 2.1, 2.1, 2.1, 2.2, 2.2, 2.2, 2.3, 2.3, 2.3, 2.3, 2.3, 2.3, 2.4, 2.4, 2.5, 2.5, 2.5, 2.85, 3.0],
      (v) => `${v.toFixed(2)}%`,
      'Low: J.P. Morgan AM · High: Vanguard'
    ),
    statsFor(
      'Global real GDP 2027',
      '%',
      [2.7, 2.7, 2.7, 2.8, 2.8, 2.8, 3.0, 3.0, 3.0, 3.0, 3.2, 3.3, 3.3, 3.4, 3.4, 3.4, 3.4, 3.4, 3.5],
      (v) => `${v.toFixed(2)}%`,
      'Low: HSBC, J.P. Morgan GR, Pictet · High: UBS'
    ),
    statsFor(
      'Fed funds YE 2027',
      '%',
      [4.0, 4.25, 4.375, 4.375, 4.375, 4.38, 4.4, 4.5, 4.625, 4.625, 4.75, 4.875],
      (v) => `${v.toFixed(2)}%`,
      'Includes 4.625% official Fed median'
    ),
    statsFor(
      'Gold 2027 targets',
      '$/oz',
      [4000, 4300, 4400, 4500, 4500, 5000, 6300],
      (v) => `$${Math.round(v).toLocaleString()}`,
      'Low: State Street · High: J.P. Morgan GR (long-term)'
    ),
    statsFor(
      'Hyperscaler / DC capex',
      '$T',
      [1.1, 1.1, 1.2, 1.4, 1.4, 1.5, 1.7, 1.7],
      (v) => `$${v.toFixed(2)}T`,
      'Excludes Gartner $4.05T total AI spend'
    ),
  ];
}

const TOPIC_REGEXES: { topic: string; re: RegExp }[] = [
  { topic: 'Debt, deficits & credit', re: /\b(debt|deficits?|fiscal|credit|spreads?|bonds?|yields?|treasur\w*|sovereign)\b/i },
  { topic: 'Rates & central banks', re: /\b(rates?|fed|ecb|boe|boj|hikes?|cuts?|easing|tightening)\b/i },
  { topic: 'Inflation (CPI / PCE)', re: /\b(inflation|cpi|pce|hicp|disinflation)\b/i },
  { topic: 'AI agents & autonomy', re: /\b(agents?|agentic|autonomous)\b/i },
  { topic: 'Security & cyber', re: /\b(cyber\w*|security|breach\w*|attack\w*|cves?|prompt injection)\b/i },
  { topic: 'Quantum & post-quantum', re: /\b(quantum|qubits?|pqc|post-quantum|fault-tolerant)\b/i },
  { topic: 'Power, grid & data centers', re: /\b(power|electricity|grid|turbines?|nuclear|watts?|gw|data centers?)\b/i },
  { topic: 'Pricing, payback & SaaS', re: /\b(roi|monetiz\w*|outcome\w*|pricing|per-seat|saas|payback|margins?)\b/i },
  { topic: 'Private markets & M&A', re: /\b(private|secondar\w*|m&a|acquisitions?|ipo|buyouts?|venture)\b/i },
  { topic: 'Oil & Strait of Hormuz', re: /\b(oil|brent|hormuz|crude|opec|middle east|gas)\b/i },
  { topic: 'Chips, memory & compute', re: /\b(chips?|gpus?|nvidia|micron|asics?|semiconductors?|memory|hbm|compute|silicon)\b/i },
  { topic: 'Gold & commodities', re: /\b(gold|precious|metals?|commodit\w*)\b/i },
  { topic: 'Defense & space', re: /\b(defense|space|satellites?|starship|military|dual-use)\b/i },
  { topic: 'China', re: /\b(china|chinese)\b/i },
  { topic: 'Robotics & physical AI', re: /\b(robot\w*|humanoid\w*|physical ai|edge ai|autonomous vehicles?)\b/i },
  { topic: 'Biotech & pharma AI', re: /\b(biotech|pharma|drug|medicine|clinical|pharmacovigilance|wet-lab)\b/i },
  { topic: 'India', re: /\b(india|indian)\b/i },
  { topic: 'Crypto & stablecoins', re: /\b(crypto|bitcoin|stablecoins?|blockchain|tokeniz\w*|on-chain|onchain)\b/i },
];

export function computeTopicShares(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[]
): TopicShareRow[] {
  const allDocs = buildDocs(institutions, investors, 'all');
  const denom = Math.max(allDocs.length, 1);

  return TOPIC_REGEXES.map(({ topic, re }) => {
    const matched = allDocs.filter((d) => re.test(d.text));
    return {
      topic,
      count: matched.length,
      pct: Math.round((matched.length / denom) * 100),
      sources: matched.map((d) => ({ name: d.name, url: d.url })),
    };
  }).sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

export function computeThemeCoOccurrence(institutions: InstitutionOutlook[], topK = 10): CoOccurrenceRow[] {
  const map = new Map<string, { count: number; sample: string[] }>();
  for (const inst of institutions) {
    const themes = Array.from(new Set(inst.themes)).sort();
    for (let a = 0; a < themes.length; a++) {
      for (let b = a + 1; b < themes.length; b++) {
        const key = `${themes[a]} + ${themes[b]}`;
        let entry = map.get(key);
        if (!entry) {
          entry = { count: 0, sample: [] };
          map.set(key, entry);
        }
        entry.count += 1;
        if (entry.sample.length < 3) entry.sample.push(inst.name);
      }
    }
  }
  const denom = Math.max(institutions.length, 1);
  return Array.from(map.entries())
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .slice(0, topK)
    .map(([pair, v]) => ({
      pair,
      count: v.count,
      pct: Math.round((v.count / denom) * 100),
      sample: v.sample,
    }));
}

export function computeThemeGraph(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[],
  nodeLimit = 8
): ThemeGraph {
  const allDocs = buildDocs(institutions, investors, 'all');
  const docTopics = allDocs.map((d) => ({
    name: d.name,
    topics: TOPIC_REGEXES.filter(({ re }) => re.test(d.text)).map(({ topic }) => topic),
  }));
  const counts = new Map<string, number>();
  for (const dt of docTopics) {
    for (const t of dt.topics) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  const topNames = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, nodeLimit)
    .map(([name]) => name);
  const topSet = new Set(topNames);

  const cx = 380;
  const cy = 132;
  const rx = 196;
  const ry = 88;

  const nodes: ThemeGraphNode[] = topNames.map((name, idx) => {
    const angle = (idx / topNames.length) * Math.PI * 2 - Math.PI / 2;
    const x = Math.round(cx + rx * Math.cos(angle));
    const y = Math.round(cy + ry * Math.sin(angle));
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const align: 'start' | 'middle' | 'end' =
      Math.abs(cosA) < 0.25 ? 'middle' : cosA > 0 ? 'start' : 'end';
    const lx = align === 'middle' ? x : x + (cosA > 0 ? 14 : -14);
    const ly = align === 'middle' ? y + (sinA < 0 ? -16 : 22) : y + 4;
    return {
      id: name,
      label: name,
      count: counts.get(name) ?? 0,
      x,
      y,
      align,
      lx,
      ly,
    };
  });

  const edgeMap = new Map<string, { from: string; to: string; count: number; sample: string[] }>();
  for (const dt of docTopics) {
    const ts = dt.topics.filter((t) => topSet.has(t)).sort();
    for (let a = 0; a < ts.length; a++) {
      for (let b = a + 1; b < ts.length; b++) {
        const key = `${ts[a]}|||${ts[b]}`;
        let entry = edgeMap.get(key);
        if (!entry) {
          entry = { from: ts[a], to: ts[b], count: 0, sample: [] };
          edgeMap.set(key, entry);
        }
        entry.count += 1;
        if (entry.sample.length < 3) entry.sample.push(dt.name);
      }
    }
  }

  const edges = Array.from(edgeMap.values()).filter((e) => e.count >= 5);
  const maxEdge = edges.reduce((m, e) => Math.max(m, e.count), 1);
  return { nodes, edges, maxEdge };
}

export function computeRegionStances(institutions: InstitutionOutlook[]): RegionStanceRow[] {
  const map = new Map<string, { positive: number; neutral: number; cautious: number }>();
  for (const inst of institutions) {
    const cur = map.get(inst.region) ?? { positive: 0, neutral: 0, cautious: 0 };
    const m = inst.stance.macro;
    if (m === 'Bullish' || m === 'Constructive' || m === 'Overweight') cur.positive += 1;
    else if (m === 'Cautious' || m === 'Bearish' || m === 'Underweight' || m === 'Skeptical') cur.cautious += 1;
    else cur.neutral += 1;
    map.set(inst.region, cur);
  }
  return Array.from(map.entries())
    .map(([region, c]) => {
      const total = c.positive + c.neutral + c.cautious;
      return { region, total, ...c, posPct: Math.round((c.positive / Math.max(total, 1)) * 100) };
    })
    .sort((a, b) => b.total - a.total);
}

const TECH_TREND_DEFS: { trend: string; re: RegExp }[] = [
  { trend: 'Agents & multi-step workflows', re: /\b(agents?|agentic|multi-agent)\b/i },
  { trend: 'Power, grid & data centers', re: /\b(power|grid|electricity|turbines?|nuclear|watts?|gw|data centers?)\b/i },
  { trend: 'Cyber defense & agent identity', re: /\b(cyber\w*|security|breach\w*|cves?|agent identity)\b/i },
  { trend: 'Quantum & post-quantum security', re: /\b(quantum|qubits?|pqc|post-quantum|fault-tolerant)\b/i },
  { trend: 'Outcome pricing & AI payback', re: /\b(roi|outcome\w*|per-seat|saas|monetiz\w*|pricing)\b/i },
  { trend: 'Chips, custom ASICs & memory', re: /\b(chips?|asics?|gpus?|nvidia|micron|memory|hbm|semiconductors?|silicon)\b/i },
  { trend: 'Physical AI, robotics & edge', re: /\b(robot\w*|humanoid\w*|physical ai|edge ai|world models?)\b/i },
  { trend: 'Open-weight & sovereign models', re: /\b(open-weight|open weight|open-source|sovereign|local inference)\b/i },
  { trend: 'Stablecoins, RWAs & tokenization', re: /\b(stablecoins?|tokeniz\w*|agentic commerce|on-chain|onchain|blockchain)\b/i },
  { trend: 'AI in biotech & pharma', re: /\b(biotech|pharma|drug|medicine|clinical|cancer|health\w*|science)\b/i },
  { trend: 'Space, LEO & defense tech', re: /\b(space|orbital|starship|satellites?|defense|dual-use)\b/i },
];

const MACRO_TREND_DEFS: { trend: string; re: RegExp }[] = [
  { trend: 'Sticky inflation & higher rates', re: /\b(inflation|sticky|higher for longer|cpi|pce|hicp)\b/i },
  { trend: 'Fiscal deficits & bond supply', re: /\b(fiscal|deficits?|sovereign|debt|treasur\w*|bund|oat)\b/i },
  { trend: 'Oil shocks & Strait of Hormuz', re: /\b(oil|hormuz|brent|middle east|energy shock|crude)\b/i },
  { trend: 'Bond income & shorter duration', re: /\b(bond income|starting yields?|carry|short-maturity|floating-rate|duration)\b/i },
  { trend: 'Broadening beyond mega-cap tech', re: /\b(broaden\w*|rotation|small\/mid|value|industrials|healthcare|diversif\w*)\b/i },
  { trend: 'Emerging Asia & India growth', re: /\b(india|emerging|developing asia|em )\b/i },
  { trend: 'Gold as fiscal hedge', re: /\b(gold|precious metals?)\b/i },
  { trend: 'Private credit, secondaries & M&A', re: /\b(private credit|secondar\w*|m&a|acquisitions?|asset-based|exit)\b/i },
];

function computeTrendGroup(
  defs: { trend: string; re: RegExp }[],
  docs: CorpusDoc[]
): TrendBreakdownRow[] {
  const denom = Math.max(docs.length, 1);
  return defs
    .map(({ trend, re }) => {
      const matched = docs.filter((d) => re.test(d.text));
      return {
        trend,
        docs: matched.length,
        pct: Math.round((matched.length / denom) * 100),
        examples: matched.slice(0, 3).map((d) => d.name),
        sources: matched.map((d) => ({ name: d.name, url: d.url })),
      };
    })
    .sort((a, b) => b.docs - a.docs);
}

export function computeTechAndMacroTrends(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[]
): { tech: TrendBreakdownRow[]; macro: TrendBreakdownRow[] } {
  const allDocs = buildDocs(institutions, investors, 'all');
  return {
    tech: computeTrendGroup(TECH_TREND_DEFS, allDocs),
    macro: computeTrendGroup(MACRO_TREND_DEFS, allDocs),
  };
}

const SECTOR_SUBTOPICS: {
  id: SectorBreakdown['id'];
  label: string;
  gate: RegExp;
  topics: { topic: string; re: RegExp }[];
}[] = [
  {
    id: 'ai',
    label: 'AI',
    gate: /\b(ai|artificial intelligence|llm|llms|agents?|agentic|models?|inference|open-weight|biotech)\b/i,
    topics: [
      { topic: 'Agents & multi-step workflows', re: /\b(agents?|agentic|multi-agent|autonomous)\b/i },
      { topic: 'Governance, safety & liability', re: /\b(courts?|regulat\w*|liability|governance|compliance|audit|safety|policy)\b/i },
      { topic: 'ROI, outcome pricing & SaaS shift', re: /\b(roi|outcome\w*|per-seat|saas|monetiz\w*|pricing|payback)\b/i },
      { topic: 'Data centers, power & grid limits', re: /\b(power|grid|electricity|turbines?|nuclear|watts?|gw|data centers?|capex)\b/i },
      { topic: 'Chips, custom ASICs & memory', re: /\b(chips?|asics?|gpus?|nvidia|micron|memory|hbm|semiconductors?|silicon)\b/i },
      { topic: 'Open-weight & sovereign models', re: /\b(open-weight|open weight|open-source|sovereign|local inference)\b/i },
      { topic: 'Coding & software workflows', re: /\b(coding|developers?|pull requests?|software engineering|github|code)\b/i },
      { topic: 'Early-career hiring & labor', re: /\b(jobs?|hiring|labor|entry-level|early-career|workforce|layoffs?)\b/i },
      { topic: 'Biotech, pharma & science', re: /\b(biotech|pharma|drug|medicine|clinical|cancer|wet-lab|science)\b/i },
      { topic: 'Physical AI, robotics & wearables', re: /\b(robot\w*|humanoid\w*|physical ai|edge ai|world models?|glasses)\b/i },
    ],
  },
  {
    id: 'macro',
    label: 'Macro & Markets',
    gate: /\b(fed|rates?|inflation|gdp|s&p|equit\w*|bonds?|yields?|credit|fiscal|deficits?|m&a|fintech)\b/i,
    topics: [
      { topic: 'Rates, Fed & inflation', re: /\b(fed|rates?|ecb|boe|boj|inflation|cpi|pce|hicp)\b/i },
      { topic: 'Debt-funded capex & credit', re: /\b(capex|debt|borrowing|bond|free cash flow|credit|spreads?)\b/i },
      { topic: 'Equities broadening & EPS', re: /\b(broaden\w*|rotation|s&p|equit\w*|eps|earnings|multiples?|valuation)\b/i },
      { topic: 'Private credit, M&A & IPOs', re: /\b(private credit|secondar\w*|m&a|ipo|buyouts?|venture)\b/i },
      { topic: 'Fintech & agentic payments', re: /\b(fintech|payments?|stablecoins?|charters?|b2b|commerce|banking)\b/i },
    ],
  },
  {
    id: 'crypto',
    label: 'Crypto',
    gate: /\b(crypto|bitcoin|btc|eth|ethereum|stablecoins?|blockchain|tokeniz\w*|defi|on-chain|onchain|rwa)\b/i,
    topics: [
      { topic: 'Stablecoins & payment rails', re: /\b(stablecoins?|usdc|payment\w*|settlement|b2b|commerce|card)\b/i },
      { topic: 'Tokenized assets (RWAs) & DeFi', re: /\b(tokeniz\w*|rwa|real-world|defi|collateral|on-chain|onchain)\b/i },
      { topic: 'Bitcoin cycle & macro liquidity', re: /\b(bitcoin|btc|all-time high|fed|inflation|rates?|etfs?|halving|store of value)\b/i },
      { topic: 'Regulation & G20 rulebooks', re: /\b(regulat\w*|g20|rulebook\w*|clarity act|sec|cftc|sovereign)\b/i },
      { topic: 'Crypto x AI agents & compute', re: /\b(ai|agents?|compute|miners?|hosting|open-weight)\b/i },
      { topic: 'Quantum & math security risks', re: /\b(quantum|cryptograph\w*|post-quantum|security)\b/i },
    ],
  },
  {
    id: 'quantum',
    label: 'Quantum',
    gate: /\b(quantum|qubits?|pqc|post-quantum|fault-tolerant)\b/i,
    topics: [
      { topic: 'Post-quantum security (PQC)', re: /\b(pqc|post-quantum|cryptograph\w*|nist|migration|cybersecurity|executive order)\b/i },
      { topic: 'AI x quantum & math risks', re: /\b(ai|artificial intelligence|math)\b/i },
      { topic: 'Crypto & Bitcoin risk timelines', re: /\b(bitcoin|crypto|blockchain|rsa|ecc|harvest now)\b/i },
      { topic: 'Enterprise & VC roadmaps', re: /\b(enterprise|business|commercial|industrial|venture|funding|budgets?)\b/i },
      { topic: 'Error correction & logical qubits', re: /\b(logical|error|qec|fault-tolerant|fidelity|surface code|qldpc)\b/i },
      { topic: 'Modular & distributed hardware', re: /\b(distributed|modular|chip|trapped-ion|neutral-atom|photonic|cockatoo|sol|libra)\b/i },
    ],
  },
  {
    id: 'cyber',
    label: 'Cybersecurity',
    gate: /\b(cyber\w*|security|breach\w*|cves?|ransomware|pqc|post-quantum)\b/i,
    topics: [
      { topic: 'AI-driven security spending', re: /\b(spend\w*|budgets?|boards?|cisos?|defense|swarms?|decoys?)\b/i },
      { topic: 'AI agent permissions & identity', re: /\b(agents?|agentic|permissions?|identity|tokens?|privileg\w*)\b/i },
      { topic: 'Compliance, CISO & governance', re: /\b(sovereign\w*|regulat\w*|compliance|board|ciso|audit|govern\w*)\b/i },
      { topic: 'Banks, utilities & outage risks', re: /\b(bank\w*|utilit\w*|grid|outage|water|power|hospital|telecom|infrastructure)\b/i },
      { topic: 'Post-quantum migration', re: /\b(quantum|pqc|post-quantum|cryptograph\w*|nist)\b/i },
      { topic: 'Cloud & supply-chain exposure', re: /\b(cloud|supplier|supply chain|identit\w*|credentials?)\b/i },
      { topic: 'Machine-speed attacks & CVEs', re: /\b(machine-speed|cves?|exploit\w*|vulnerabilit\w*|automated|zero-day)\b/i },
    ],
  },
  {
    id: 'energy_space',
    label: 'Energy & Space',
    gate: /\b(nuclear|smrs?|turbines?|oil|hormuz|batter\w*|grid|space|orbital|satellites?|solar|power)\b/i,
    topics: [
      { topic: 'Data-center power & grid limits', re: /\b(data centers?|grid|power|electricity|congestion)\b/i },
      { topic: 'Battery storage & grid gear', re: /\b(batter\w*|storage|sodium-ion|lfp|transformers?|turbines?)\b/i },
      { topic: 'Oil supply & Strait of Hormuz', re: /\b(oil|hormuz|brent|crude|opec|middle east)\b/i },
      { topic: 'Nuclear SMRs & restarts', re: /\b(nuclear|smrs?|reactor|enrichment|nrc|holtec)\b/i },
      { topic: 'Space power, LEO & defense', re: /\b(space|orbital|leo|satellites?|lunar|defense|thermal)\b/i },
    ],
  },
];

export function computeSectorBreakdowns(
  institutions: InstitutionOutlook[],
  investors: PrimaryOutlook[]
): SectorBreakdown[] {
  const allDocs = buildDocs(institutions, investors, 'all');
  return SECTOR_SUBTOPICS.map((sec) => {
    const sectorDocs = allDocs.filter((d) => sec.gate.test(d.text));
    const denom = Math.max(sectorDocs.length, 1);
    const topics = sec.topics
      .map(({ topic, re }) => {
        const matched = sectorDocs.filter((d) => re.test(d.text));
        return {
          topic,
          count: matched.length,
          pct: Math.round((matched.length / denom) * 100),
          sources: matched.map((d) => ({ name: d.name, url: d.url })),
        };
      })
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
    return {
      id: sec.id,
      label: sec.label,
      totalDocs: sectorDocs.length,
      topics,
    };
  });
}

export interface TopRiskRow {
  risk: string;
  count: number;
  pct: number;
  firms: string[];
}

const TOP_RISK_DEFS: { risk: string; re: RegExp }[] = [
  { risk: 'Inflation stays high / more rate hikes', re: /inflation|stagflat|hik|higher[- ]for[- ]longer|\brate/i },
  { risk: 'Oil shock / Middle East / Strait of Hormuz', re: /hormuz|oil|energy|middle east|iran/i },
  { risk: 'Government debt / bond-yield spike / French election', re: /fiscal|deficit|sovereign|france|french|oat|debt ceiling|term premi/i },
  { risk: 'Tariffs / trade fragmentation / geopolitics', re: /tariff|trade|fragment|geopolit/i },
  { risk: 'Credit defaults / neocloud / private debt stress', re: /credit|default|neocloud|private debt|refinanc|spread|ccc|bdc/i },
  { risk: 'AI spending slowdown / payback miss / bubble', re: /\bai\b.*(?:capex|bubble|payback|monetiz|disappoint|overinvest|stall|slowdown)/i },
  { risk: 'Power grid / turbine / permitting delays', re: /power|grid|turbine|permitt|electric/i },
];

export function computeTopRisks(institutions: InstitutionOutlook[]): TopRiskRow[] {
  const denom = Math.max(institutions.length, 1);
  return TOP_RISK_DEFS.map(({ risk, re }) => {
    const matched = institutions.filter((inst) => re.test(inst.topRisks.join(' ')));
    return {
      risk,
      count: matched.length,
      pct: Math.round((matched.length / denom) * 100),
      firms: matched.map((m) => m.name),
    };
  }).sort((a, b) => b.count - a.count || a.risk.localeCompare(b.risk));
}
