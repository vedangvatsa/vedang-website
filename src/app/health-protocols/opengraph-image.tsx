import { generateTerminalOgImage, ogSize } from '@/lib/og-image';
import { HEALTH_PROTOCOL_CREATORS_LABEL, HEALTH_PROTOCOLS_STATS } from '@/lib/health-protocols-data';

export const runtime = 'nodejs';
export const alt = `Health Protocols: timecoded recommendations from ${HEALTH_PROTOCOL_CREATORS_LABEL}`;
export const size = ogSize;
export const contentType = 'image/png';

export default async function Image() {
  const { protocolCount, videoCount, categoryCount } = HEALTH_PROTOCOLS_STATS;

  return generateTerminalOgImage(
    'Health',
    'Protocols',
    'veda.ng/health-protocols',
    [
      { text: 'indexing transcripts...', color: 'command' },
      { text: '', color: 'success' },
      { text: `${protocolCount.toLocaleString()} lines`, color: 'success' },
      { text: `${videoCount.toLocaleString()} videos`, color: 'success' },
      { text: `${categoryCount} topics · 3 creators`, color: 'success' },
    ],
  );
}