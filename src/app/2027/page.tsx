import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { Outlooks2027Hub, Outlooks2027Dataset } from '@/components/outlooks-2027-hub';
import dataset from '@/data/outlooks-2027.json';

const instCount = dataset.institutions.length;
const primaryCount = dataset.xPredictions.predictions.length;

export const metadata: Metadata = generateMetadata({
  title: '2027 Outlooks: Economy, S&P 500, Fed Rates, AI & Tech',
  description: `Compare ${instCount + primaryCount} 2027 forecasts from ${instCount} banks, central banks, and ${primaryCount} investors: US GDP, Fed rate, S&P 500 targets, gold, AI capex, crypto, and quantum.`,
  url: '/2027',
  ogImage: '/2027/opengraph-image',
  ogImageAlt: `2027 Outlooks: Economy, S&P 500, Fed Rates, AI & Tech across ${instCount + primaryCount} forecasts`,
  keywords: [
    '2027 outlooks',
    '2027 investment outlook',
    '2027 macro outlook',
    '2027 S&P 500 targets',
    '2027 AI agents',
    '2027 crypto tokenization outlook',
    '2027 quantum computing PQC',
    '2027 AI capex',
  ],
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: `2027 Outlooks: ${instCount} Institutional Reports and ${primaryCount} Investor, Founder, and Analyst Memos`,
  description: `Structured comparison of ${instCount} institutional, central bank, multilateral, and research 2027 reports alongside ${primaryCount} essays, posts, and memos from investors, founders, and analysts.`,
  url: 'https://veda.ng/2027',
  datePublished: '2026-12-26',
  dateModified: '2026-12-30',
  isAccessibleForFree: true,
  inLanguage: 'en',
  license: {
    '@type': 'CreativeWork',
    name: 'All Rights Reserved - No reproduction or redistribution without prior written permission.',
    url: 'https://veda.ng/privacy',
  },
  creator: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
  variableMeasured: [
    'US Real GDP Growth 2027',
    'Global Real GDP Growth 2027',
    'Federal Funds Rate 2027',
    'S&P 500 Year-End 2027 Target',
    'Gold 2027 Target',
    '2027 AI Capital Expenditure',
  ],
  distribution: [
    {
      '@type': 'DataDownload',
      encodingFormat: 'application/pdf',
      contentUrl: 'https://veda.ng/2027.pdf',
      name: '2027 Outlooks Report (PDF)',
    },
  ],
  keywords: ['2027 outlook', 'macroeconomics', 'S&P 500', 'gold', 'AI capex', 'interest rates'],
};

export default function Outlooks2027Page() {
  return (
    <div className="w-full space-y-6 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
      />
      <BreadcrumbSchema items={[{ name: '2027 Outlooks', url: 'https://veda.ng/2027' }]} />

      <div>
        <PageHero
          title="2027 Outlooks"
          subtitle={
            <>
              What {instCount} institutions and {primaryCount} investors, founders, and analysts expect in 2027 - read the{' '}
              <Link
                href="/2027.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
              >
                <span>PDF Report</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            </>
          }
        />
        <div className="-mt-3">
          <AuthorByline
            socials
            links={[{ label: 'Hire / Connect', href: '/contact', noSeparator: true }]}
          />
        </div>
      </div>

      <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
        Institutional forecasts center on 2.0% to 2.5% US growth, a year-end 2027 US Fed rate of 4.00% to 5.00%, and 7,400 to 8,900 on the
        S&amp;P 500, while tracking $1.1T to $1.7T in data-center spending and power-grid delays. Reports and memos
        also cover autonomous agents, cyber defense, tokenized assets, post-quantum security, nuclear power, and robotics.
      </p>

      <section aria-label="2027 Outlooks data and diagrams" className="w-full">
        <Outlooks2027Hub data={dataset as Outlooks2027Dataset} />
      </section>
    </div>
  );
}
