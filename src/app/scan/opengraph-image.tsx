import { generateTerminalOgImage, ogSize } from '@/lib/og-image';

export const runtime = 'nodejs';
export const alt = 'AI & Web Readiness Scanner on veda.ng';
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  return generateTerminalOgImage(
    'AI & Web',
    'Readiness Scanner',
    'veda.ng/scan',
    [
      { text: '$ POST /api/v1/scan', color: 'command' },
      { text: '', color: 'success' },
      { text: 'score     87/100  grade A', color: 'success' },
      { text: 'SEO · MCP · llms.txt · OpenAPI', color: 'success' },
      { text: '61 checks · 6 readiness layers', color: 'success' },
    ],
    'Instant audit for AI search, agents, and technical SEO',
  );
}