import { Metadata } from 'next';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';

export const metadata: Metadata = {
  title: 'Blink: Hands-Free Tech Reader',
  description:
    'Control what you read by blinking. Browse 500 curated tech facts and 287 AI & Web3 glossary diagrams hands-free with local browser eye tracking and zero scrolling.',
  alternates: {
    canonical: 'https://veda.ng/blink',
  },
  openGraph: {
    title: 'Blink: Hands-Free Tech Reader | veda.ng',
    description:
      'Every blink turns the page. Browse 500 tech facts, famous software bugs, protocols, and 287 AI & Web3 diagrams locally in your browser.',
    url: 'https://veda.ng/blink',
    type: 'website',
    images: [
      {
        url: '/blink/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'Blink: Hands-Free Tech Reader on veda.ng',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Blink: Hands-Free Tech Reader',
    description:
      'Every blink turns the page. 500 curated tech facts & 287 AI/Web3 diagrams, running 100% locally in your browser.',
    images: ['/blink/opengraph-image'],
  },
};

const blinkAppSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Blink: Hands-Free Tech Reader',
  url: 'https://veda.ng/blink',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'All',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  description:
    'Hands-free technical reading interface controlled by webcam eye-blink detection locally in the browser across 500 curated tech pages and 287 AI & Web3 glossary entries.',
  author: {
    '@type': 'Person',
    name: 'Vedang Vatsa',
    url: 'https://veda.ng',
  },
};

export default function BlinkLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blinkAppSchema) }}
      />
      <BreadcrumbSchema items={[{ name: 'Blink', url: 'https://veda.ng/blink' }]} />
      {children}
    </>
  );
}
