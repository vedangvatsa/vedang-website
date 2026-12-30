import { generateTerminalOgImage, ogSize } from '@/lib/og-image';
import dataset from '@/data/outlooks-2027.json';

const instCount = dataset.institutions.length;
const memoCount = dataset.xPredictions.predictions.length;

export const alt = `2027 Outlooks: ${instCount} Institutions & ${memoCount} Memos | veda.ng`;
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    '2027 Outlooks',
    'Banks, VCs & Founders',
    'veda.ng/2027',
    [
      { text: '$ veda 2027 --sources', color: 'command' },
      { text: `${instCount} institutions`, color: 'success' },
      { text: `${memoCount} memos & posts`, color: 'success' },
      { text: 'Macro, AI, crypto & quantum', color: 'success' },
    ],
    'US GDP, Fed rates, S&P 500, gold & AI capex.',
  );
}
