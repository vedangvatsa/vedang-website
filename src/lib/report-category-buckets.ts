/**
 * Compact, non-overlapping library filters. Each raw JSON tag maps to exactly
 * one canonical bucket below (technical research vs enterprise vs ethics, etc.).
 */

export const AI_LIBRARY_CATEGORIES = [
  'AI Research',
  'Industry & Enterprise',
  'Healthcare & Science',
  'Ethics & Policy',
  'Finance & Investment',
  'Society & Labor',
  'Robotics & Hardware',
  'Security & Defense',
  'Climate & Energy',
  'Creative & Media',
] as const;

export const WEB3_LIBRARY_CATEGORIES = [
  'State of Crypto',
  'Institutional & Enterprise',
  'DeFi & Finance',
  'Regulation & Policy',
  'Security & Privacy',
  'Infrastructure',
  'Governance & DAOs',
  'NFTs & Culture',
] as const;

const AI_RAW_TO_CANONICAL: Record<string, (typeof AI_LIBRARY_CATEGORIES)[number]> = {
  'AI Research': 'AI Research',
  'ML Foundations': 'AI Research',
  'NLP & Language': 'AI Research',
  'Computer Vision': 'AI Research',
  'Generative AI': 'AI Research',
  'Knowledge & Graphs': 'AI Research',
  'Reasoning & RL': 'AI Research',
  'Multimodal AI': 'AI Research',
  'RAG & Memory': 'AI Research',
  'Agentic AI': 'AI Research',
  'AI Infrastructure': 'AI Research',
  'AI Safety': 'Ethics & Policy',
  'Enterprise AI': 'Industry & Enterprise',
  'AI Economy': 'Industry & Enterprise',
  'Industry & Enterprise': 'Industry & Enterprise',
  'AI in Healthcare': 'Healthcare & Science',
  'Healthcare & Science': 'Healthcare & Science',
  'Ethics & Policy': 'Ethics & Policy',
  'AI Ethics & Safety': 'Ethics & Policy',
  'Finance & Investment': 'Finance & Investment',
  'Society & Labor': 'Society & Labor',
  'Robotics & RL': 'Robotics & Hardware',
  'Robotics & Hardware': 'Robotics & Hardware',
  'Security & Defense': 'Security & Defense',
  'Climate & Energy': 'Climate & Energy',
  'Creative & Media': 'Creative & Media',
};

const WEB3_RAW_TO_CANONICAL: Record<string, (typeof WEB3_LIBRARY_CATEGORIES)[number]> = {
  'State of Crypto': 'State of Crypto',
  'Adoption & Geography': 'State of Crypto',
  'Agentic Web3': 'Infrastructure',
  'Institutional & Enterprise': 'Institutional & Enterprise',
  'RWA & Institutions': 'Institutional & Enterprise',
  'DeFi & Finance': 'DeFi & Finance',
  'DeFi & Markets': 'DeFi & Finance',
  'Stablecoins & Payments': 'DeFi & Finance',
  'Regulation & Policy': 'Regulation & Policy',
  'Regulation & Compliance': 'Regulation & Policy',
  'CBDC & Policy': 'Regulation & Policy',
  'Security & Privacy': 'Security & Privacy',
  'Web3 Security': 'Security & Privacy',
  'ZK & Scaling': 'Infrastructure',
  Infrastructure: 'Infrastructure',
  'Blockchain & Infrastructure': 'Infrastructure',
  'L2 & Consensus': 'Infrastructure',
  'Ethereum & Smart Contracts': 'Infrastructure',
  'Bitcoin & Monetary': 'Infrastructure',
  'Web3 & Identity': 'Infrastructure',
  'Governance & DAOs': 'Governance & DAOs',
  'NFTs & Culture': 'NFTs & Culture',
  'NFTs & Digital Assets': 'NFTs & Culture',
};

export function canonicalReportCategory(
  corpus: 'ai' | 'web3',
  rawCategory: string | undefined
): string {
  const raw = (rawCategory || '').trim();
  if (!raw) return '';
  const map = corpus === 'web3' ? WEB3_RAW_TO_CANONICAL : AI_RAW_TO_CANONICAL;
  const canonical = map[raw];
  if (canonical) return canonical;
  // Never surface raw OpenAlex tags in the UI; keep a single fallback bucket.
  return corpus === 'web3' ? 'State of Crypto' : 'AI Research';
}

export function reportMatchesCategoryFilter(
  corpus: 'ai' | 'web3',
  rawCategory: string | undefined,
  selectedCanonical: string
): boolean {
  if (!selectedCanonical) return true;
  return canonicalReportCategory(corpus, rawCategory) === selectedCanonical;
}