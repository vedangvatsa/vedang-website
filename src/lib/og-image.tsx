import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import { essays } from '@/lib/essays';

export const ogSize = { width: 1200, height: 630 };

export function loadOgAssets() {
  let avatarBase64 = '';
  try {
    const iconData = fs.readFileSync(path.join(process.cwd(), 'public/images/icon.png'));
    avatarBase64 = `data:image/png;base64,${iconData.toString('base64')}`;
  } catch (e) {
    console.error('Failed to load avatar', e);
  }

  let interBold, interRegular;
  try {
    interBold = fs.readFileSync(path.join(process.cwd(), 'public/fonts/Inter-Bold.ttf'));
    interRegular = fs.readFileSync(path.join(process.cwd(), 'public/fonts/Inter-Regular.ttf'));
  } catch (e) {
    console.error('Failed to load fonts', e);
  }

  return { avatarBase64, interBold, interRegular };
}

function stripOgPunctuation(text: string) {
  return String(text || '')
    .replace(/[—–]/g, '-')
    .replace(/:/g, ' -')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitTitleTwoLines(title: string): [string, string] {
  const words = stripOgPunctuation(title).split(' ').filter(Boolean);
  if (words.length <= 1) return [words[0] || title, ''];
  if (words.length === 2) return [words[0], words[1]];

  const total = words.join(' ').length;
  let best = 1;
  let bestScore = Infinity;
  for (let i = 1; i < words.length; i++) {
    const left = words.slice(0, i).join(' ');
    const right = words.slice(i).join(' ');
    const balance = Math.abs(left.length - right.length);
    const overflow = Math.max(0, left.length - 22) + Math.max(0, right.length - 22);
    const preferShortFirst = left.length <= 16 ? -4 : 0;
    const score = balance + overflow * 3 + preferShortFirst;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
    if (left.length > total * 0.7) break;
  }
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

function wrapWords(text: string, maxChars: number, maxLines: number) {
  const words = stripOgPunctuation(text).split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) {
        const rest = [word, ...words.slice(words.indexOf(word) + 1)].join(' ');
        current = rest.length > maxChars
          ? rest.slice(0, maxChars).replace(/\s+\S*$/, '').trim()
          : rest;
        break;
      }
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

const LEFT_TEXT_WIDTH = 620;

function titleFontSize(line1: string, line2: string) {
  const longest = Math.max(line1.length, line2.length);
  if (longest > 26) return 64;
  if (longest > 20) return 76;
  if (longest > 16) return 88;
  if (longest > 12) return 100;
  return 112;
}

function maxCharsFor(fontSize: number) {
  return Math.max(8, Math.floor(LEFT_TEXT_WIDTH / (fontSize * 0.58)));
}

function urlFontSize(url: string) {
  if (url.length > 36) return 30;
  if (url.length > 26) return 34;
  return 40;
}

export interface TerminalLine {
  text: string;
  color: 'command' | 'success';
}

export function generateOgImage(title: string, subtitle?: string, slug?: string) {
  const [line1, line2] = splitTitleTwoLines(title);
  const url = slug ? `veda.ng/${slug}` : 'veda.ng';
  const cardLines: TerminalLine[] = [
    { text: `$ ${slug || 'essay'}`, color: 'command' },
    { text: 'essay', color: 'success' },
    { text: 'veda.ng', color: 'success' },
  ];
  return generateTerminalOgImage(line1, line2, url, cardLines, subtitle);
}

export function generateTerminalOgImage(
  titleLine1: string,
  titleLine2: string,
  url: string,
  terminalLines: TerminalLine[],
  subtitle?: string,
) {
  const { interBold, interRegular } = loadOgAssets();

  const colorMap = {
    command: '#6366f1',
    success: '#16a34a',
  };

  const line1 = stripOgPunctuation(titleLine1);
  const line2 = stripOgPunctuation(titleLine2);
  const fontSize = titleFontSize(line1, line2);
  const maxTitleChars = maxCharsFor(fontSize);
  const line1Rows = wrapWords(line1, maxTitleChars, 2);
  const line2Rows = line2 ? wrapWords(line2, maxTitleChars, 2) : [];
  const subtitleSize = 36;
  const subtitleLines = subtitle ? wrapWords(subtitle, Math.floor(LEFT_TEXT_WIDTH / (subtitleSize * 0.5)), 2) : [];
  const urlSize = urlFontSize(url);

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontFamily: 'Inter',
          padding: '52px 48px',
          background: '#f8fafc',
          color: '#0f172a',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', width: LEFT_TEXT_WIDTH }}>
          {line1Rows.map((row) => (
            <div
              key={`t1-${row}`}
              style={{
                fontSize,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                color: '#0f172a',
                display: 'flex',
              }}
            >
              {row}
            </div>
          ))}
          {line2Rows.map((row) => (
            <div
              key={`t2-${row}`}
              style={{
                fontSize,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
                color: '#0f172a',
                display: 'flex',
              }}
            >
              {row}
            </div>
          ))}
          {subtitleLines.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', marginTop: 28 }}>
              {subtitleLines.map((row) => (
                <div
                  key={row}
                  style={{
                    fontSize: subtitleSize,
                    color: '#0f172a',
                    lineHeight: 1.25,
                    display: 'flex',
                  }}
                >
                  {row}
                </div>
              ))}
            </div>
          ) : null}
          <div style={{
            fontSize: urlSize,
            fontWeight: 700,
            color: '#0f172a',
            display: 'flex',
            marginTop: subtitleLines.length > 0 ? 32 : 48,
          }}>
            {url}
          </div>
        </div>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          width: 440,
          height: 400,
          borderRadius: 16,
          background: '#f1f5f9',
          border: '2px solid #cbd5e1',
          padding: '24px 28px',
        }}>
          <div style={{ display: 'flex', gap: 10, marginBottom: 28 }}>
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#ff5f56', display: 'flex' }} />
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#ffbd2e', display: 'flex' }} />
            <div style={{ width: 16, height: 16, borderRadius: 8, background: '#27c93f', display: 'flex' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {terminalLines.map((line, i) => (
              <div key={i} style={{ fontSize: 24, color: colorMap[line.color], display: 'flex' }}>
                {line.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
      ...(interBold && interRegular ? {
        fonts: [
          { name: 'Inter', data: interRegular, weight: 400 as const, style: 'normal' as const },
          { name: 'Inter', data: interBold, weight: 700 as const, style: 'normal' as const }
        ]
      } : {})
    }
  );
}

function flattenOgText(text?: string) {
  if (!text) return '';
  return String(text).replace(/\s+/g, ' ').trim();
}

function firstOgSentence(text: string) {
  const clean = flattenOgText(text);
  if (!clean) return '';
  const match = clean.match(/^(.+?[.!?])(?:\s|$)/);
  return match ? match[1] : clean;
}

export function buildMinimalistProfileOgImage({
  name = 'Vedang Vatsa FRSA',
  role = 'Founder & Researcher',
  url = 'veda.ng',
}: {
  name?: string;
  role?: string;
  url?: string;
} = {}) {
  const { avatarBase64, interBold, interRegular } = loadOgAssets();

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Inter',
          backgroundColor: '#ffffff',
          padding: '60px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 24,
          }}
        >
          {/* Circular photo */}
          <div
            style={{
              width: 280,
              height: 280,
              borderRadius: 140,
              border: '6px solid #f1f5f9',
              boxShadow: '0 20px 30px -10px rgba(0, 0, 0, 0.15)',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#ffffff',
            }}
          >
            {avatarBase64 ? (
              <img src={avatarBase64} width={280} height={280} style={{ objectFit: 'cover' }} alt={name} />
            ) : (
              <div style={{ fontSize: 96, fontWeight: 700, color: '#9ca3af' }}>VV</div>
            )}
          </div>

          {/* Typography */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div
              style={{
                fontSize: 76,
                fontWeight: 700,
                color: '#000000',
                letterSpacing: '-0.03em',
                lineHeight: 1.1,
                display: 'flex',
              }}
            >
              {name}
            </div>
            {role ? (
              <div
                style={{
                  fontSize: 34,
                  color: '#333333',
                  fontWeight: 400,
                  display: 'flex',
                }}
              >
                {role}
              </div>
            ) : null}
            <div
              style={{
                fontSize: 26,
                color: '#777777',
                fontWeight: 400,
                display: 'flex',
              }}
            >
              {url}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
      ...(interBold && interRegular
        ? {
            fonts: [
              { name: 'Inter', data: interRegular, weight: 400 as const, style: 'normal' as const },
              { name: 'Inter', data: interBold, weight: 700 as const, style: 'normal' as const },
            ],
          }
        : {}),
    }
  );
}

export function buildMeetingOgImage() {
  return buildMinimalistProfileOgImage({
    name: 'Vedang Vatsa FRSA',
    role: 'Book a Meeting',
    url: 'veda.ng/contact',
  });
}

export function buildCourseOgImage({
  title,
  subtitle = 'Free Course',
  url = 'veda.ng',
}: {
  title: string;
  subtitle?: string;
  url?: string;
}) {
  const { interBold, interRegular } = loadOgAssets();

  let fontSize = 80;
  if (title.length > 30) fontSize = 56;
  else if (title.length > 20) fontSize = 66;
  else if (title.length > 14) fontSize = 76;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'Inter',
          backgroundColor: '#ffffff',
          padding: '60px 80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            maxWidth: 1040,
            gap: 16,
          }}
        >
          <div
            style={{
              fontSize,
              fontWeight: 700,
              color: '#000000',
              letterSpacing: '-0.03em',
              lineHeight: 1.15,
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              style={{
                fontSize: 34,
                color: '#333333',
                fontWeight: 400,
                display: 'flex',
                textAlign: 'center',
                justifyContent: 'center',
                marginTop: 8,
              }}
            >
              {subtitle}
            </div>
          ) : null}
          <div
            style={{
              fontSize: 26,
              color: '#777777',
              fontWeight: 400,
              display: 'flex',
              textAlign: 'center',
              justifyContent: 'center',
              marginTop: 12,
            }}
          >
            {url}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      headers: {
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
      ...(interBold && interRegular
        ? {
            fonts: [
              { name: 'Inter', data: interRegular, weight: 400 as const, style: 'normal' as const },
              { name: 'Inter', data: interBold, weight: 700 as const, style: 'normal' as const },
            ],
          }
        : {}),
    }
  );
}

export function buildPageOgImage(slug: string) {
  const cleanSlug = slug.replace(/\.png$/i, '');
  if (cleanSlug === 'contact') return buildMeetingOgImage();
  return buildEssayOgImage(cleanSlug);
}

export function buildEssayOgImage(slug: string) {
  const cleanSlug = slug.replace(/\.png$/i, '');
  const filePath = path.join(process.cwd(), 'src', 'content', 'essays', `${cleanSlug}.mdx`);
  let title = 'Vedang Vatsa';
  let summary = '';
  if (fs.existsSync(filePath)) {
    const { data } = matter(fs.readFileSync(filePath, 'utf8'));
    title = flattenOgText(data.title) || title;
    summary = flattenOgText(data.summary);
  } else {
    const essay = essays.find((item) => item.slug === cleanSlug);
    if (!essay) return null;
    title = flattenOgText(essay.title) || title;
    summary = flattenOgText(essay.summary);
  }
  return generateOgImage(title, firstOgSentence(summary) || undefined, cleanSlug);
}
