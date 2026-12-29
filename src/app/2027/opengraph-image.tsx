import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const alt = '2027 Outlooks | veda.ng';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    '2027 Outlooks',
    'Banks, VCs & Founders',
    'veda.ng/2027',
    [
      { text: '$ veda 2027 --sources', color: 'command' },
      { text: '48 institutions', color: 'success' },
      { text: '30 primary memos', color: 'success' },
    ],
    'Macro targets, S&P 500, gold, rates, and AI capex from primary sources.',
  );
}
