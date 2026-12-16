import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const runtime = 'nodejs';
export const alt = 'Web3 Reports & Research Archive';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'Web3',
    'Reports Library',
    'veda.ng/web3lib',
    [
      { text: 'curated reports', color: 'command' },
      { text: 'search the library', color: 'success' },
    ],
  );
}
