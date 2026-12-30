import { generateTerminalOgImage, ogSize } from '@/lib/og-image';
import dataset from '@/data/ai-personality.json';

export const alt = `AI Personality Profiles: ${dataset.summary.models} Tested AI Models | veda.ng`;
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'AI Personality Profiles',
    `Big Five Personality Scores Across ${dataset.summary.models} AI Models`,
    'veda.ng/AIPersonality',
    [
      { text: '$ veda personality --compare', color: 'command' },
      { text: `${dataset.summary.models} AI models tested on the 50-question Big Five test`, color: 'success' },
      { text: `${dataset.summary.completeProfiles} of ${dataset.summary.models} scored on all 5 traits`, color: 'success' },
      { text: `${dataset.summary.commonPattern} share the same agreeable, organized profile`, color: 'success' },
    ],
    'Big Five personality scores across 55 tested AI models.',
  );
}
