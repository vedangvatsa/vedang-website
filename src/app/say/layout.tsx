import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Say — Hands-Free Voice Tech Reader | Vedang Vatsa',
  description:
    'A hands-free, voice-controlled tech & AI reader. Say "ok" or "next" to advance, "back" to go back.',
  alternates: {
    canonical: 'https://veda.ng/say',
  },
  openGraph: {
    title: 'Say — Hands-Free Voice Tech Reader',
    description:
      'A hands-free, voice-controlled tech & AI reader. Say "ok" or "next" to advance, "back" to go back.',
    url: 'https://veda.ng/say',
    siteName: 'Vedang Vatsa',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Say — Hands-Free Voice Tech Reader',
    description:
      'A hands-free, voice-controlled tech & AI reader. Say "ok" or "next" to advance, "back" to go back.',
  },
};

export default function SayLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
