import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const alt = '2027 Outlooks: 48 Institutions vs. 75 VCs & Founders | veda.ng';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    '2027 Outlooks',
    '48 Banks vs. X',
    'veda.ng/2027',
    [
      { text: '$ veda 2027 --compare', color: 'command' },
      { text: '48 institutions', color: 'success' },
      { text: '163 X predictions', color: 'success' },
    ],
    'Macro targets, S&P 500, gold, rates & AI capex in one interactive index.',
  );
}
