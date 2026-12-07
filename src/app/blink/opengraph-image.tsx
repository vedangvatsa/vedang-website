import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const runtime = 'nodejs';
export const alt = 'Blink: Hands-Free Tech & AI Knowledge Reader on veda.ng';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'Blink',
    'Reader',
    'veda.ng/blink',
    [
      { text: '$ blink-to-learn --tech-facts 500 --glossary 287', color: 'command' },
      { text: '', color: 'success' },
      { text: 'blink -> next card (local webcam only)', color: 'success' },
      { text: 'left wink -> previous card · zero scroll', color: 'success' },
    ],
  );
}
