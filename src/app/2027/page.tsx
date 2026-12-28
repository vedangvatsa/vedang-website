import { Metadata } from 'next';
import { generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { Outlooks2027Hub, Outlooks2027Dataset } from '@/components/outlooks-2027-hub';
import dataset from '@/data/outlooks-2027.json';

export const metadata: Metadata = generateMetadata({
  title: '2027 Outlooks: 48 Institutions vs. 75 VCs & Founders',
  description:
    'Interactive index of 48 global bank & asset-manager 2027 outlooks alongside 163 predictions from 75 VCs and founders on X: S&P 500, Gold, Fed rates, GDP, and AI capex.',
  url: '/2027',
  ogImage: '/2027/opengraph-image',
  ogImageAlt: '2027 Outlooks: 48 Global Institutions vs. 75 VCs and Founders on veda.ng',
  keywords: [
    '2027 investment outlook',
    '2027 macro outlook',
    '2027 S&P 500 targets',
    '2027 gold forecast',
    '2027 AI capex',
    'Wall Street 2027 outlook',
    '2027 VC predictions',
    'Goldman Sachs Morgan Stanley UBS JPMorgan BlackRock 2027 outlook',
  ],
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: '2027 Outlooks: 48 Global Financial Institutions vs. 75 VCs & Founders',
  description:
    'Structured comparison of 48 institutional 2027 outlook reports and 163 indexed VC/founder predictions from X covering GDP, inflation, rates, S&P 500, gold, oil, and AI capex.',
  url: 'https://veda.ng/2027',
  license: {
    '@type': 'CreativeWork',
    name: 'All Rights Reserved - No reproduction or redistribution without prior written permission.',
    url: 'https://veda.ng/privacy',
  },
  creator: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
  keywords: ['2027 outlook', 'macroeconomics', 'S&P 500', 'gold', 'AI capex', 'interest rates', 'VC predictions'],
};

export default function Outlooks2027Page() {
  return (
    <div className="w-full space-y-6 pb-14">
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
              48 global financial institutions vs. 75 VCs and founders on X: every 2027 macro forecast, asset-class
              stance, AI thesis, and fault line in one interactive index.
            </>
          }
        />
        <div className="-mt-3">
          <AuthorByline socials />
        </div>
      </div>

      <section aria-label="2027 Outlooks interactive explorer" className="w-full">
        <Outlooks2027Hub data={dataset as Outlooks2027Dataset} />
      </section>

      <footer className="border-t border-border/30 pt-5 text-center space-y-1">
        <p className="mx-auto max-w-3xl text-xs leading-relaxed text-muted-foreground/70">
          Research synthesis only, not investment advice. Every forecast links directly to its originating institution
          report; blanks denote figures not explicitly published in the retrieved source.
        </p>
      </footer>
    </div>
  );
}
