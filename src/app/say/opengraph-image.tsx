import { ImageResponse } from 'next/og';

export const alt = 'Say — Hands-Free Voice Tech Reader | Vedang Vatsa';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: '#09090b',
          color: '#fafafa',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 28, color: '#a1a1aa' }}>veda.ng/say</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 68, fontWeight: 700, letterSpacing: '-0.03em' }}>
            Say &ldquo;ok&rdquo; or &ldquo;next&rdquo;
          </div>
          <div style={{ fontSize: 32, color: '#a1a1aa' }}>
            Hands-free, voice-controlled tech &amp; AI reader
          </div>
        </div>
        <div style={{ fontSize: 24, color: '#71717a' }}>Vedang Vatsa</div>
      </div>
    ),
    { ...size }
  );
}
