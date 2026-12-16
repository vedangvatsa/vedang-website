import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const runtime = 'nodejs';
export const alt = 'AI Reports & Research Library';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'AI Reports',
    'Library',
    'veda.ng/ailib',
    [
      { text: 'curated reports', color: 'command' },
      { text: 'search the library', color: 'success' },
    ],
  );
}
