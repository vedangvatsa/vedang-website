import { generateTerminalOgImage, ogSize } from '@/lib/og-image';
import dataset from '@/data/ai-personality.json';

export const alt = `AI Personality Profiles: ${dataset.summary.models} LLMs on IPIP-50 | veda.ng`;
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'AI Personality Profiles',
    `${dataset.summary.models} LLM Configurations on IPIP-50`,
    'veda.ng/AIPersonality',
    [
      { text: '$ veda personality --panel', color: 'command' },
      { text: `${dataset.summary.models} configurations, ${dataset.summary.usable} usable runs`, color: 'success' },
      { text: `${dataset.summary.completeProfiles}/55 complete five-trait profiles`, color: 'success' },
      { text: `Median kappa ${dataset.summary.medianKappa.toFixed(3)} · ${dataset.summary.evaluablePairs.toLocaleString()} pairs`, color: 'success' },
    ],
    'Big Five self-ratings, skips, chance agreement, and rank stability.',
  );
}
