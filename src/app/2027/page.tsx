import { Metadata } from 'next';
import { generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { Outlooks2027Hub, Outlooks2027Dataset } from '@/components/outlooks-2027-hub';
import dataset from '@/data/outlooks-2027.json';

const instCount = dataset.institutions.length;
const primaryCount = dataset.xPredictions.predictions.length;

export const metadata: Metadata = generateMetadata({
  title: `2027 Outlooks: ${instCount} Institutions, Investors, Founders, and Analysts`,
  description: `Comparison of ${instCount} institutional, central bank, multilateral, and research 2027 outlooks alongside ${primaryCount} essays, posts, and memos from investors, founders, and analysts.`,
  url: '/2027',
  ogImage: '/2027/opengraph-image',
  ogImageAlt: '2027 Outlooks on veda.ng',
  keywords: [
    '2027 investment outlook',
    '2027 macro outlook',
    '2027 S&P 500 targets',
    '2027 gold forecast',
    '2027 AI capex',
    '2027 venture capital predictions',
  ],
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: `2027 Outlooks: ${instCount} Institutional Reports and ${primaryCount} Investor, Founder, and Analyst Memos`,
  description: `Structured comparison of ${instCount} institutional, central bank, multilateral, and research 2027 reports alongside ${primaryCount} essays, posts, and memos from investors, founders, and analysts.`,
  url: 'https://veda.ng/2027',
  license: {
    '@type': 'CreativeWork',
    name: 'All Rights Reserved - No reproduction or redistribution without prior written permission.',
    url: 'https://veda.ng/privacy',
  },
  creator: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
  keywords: ['2027 outlook', 'macroeconomics', 'S&P 500', 'gold', 'AI capex', 'interest rates'],
};

export default function Outlooks2027Page() {
  return (
    <div className="w-full space-y-4 pb-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
      />
      <BreadcrumbSchema items={[{ name: '2027 Outlooks', url: 'https://veda.ng/2027' }]} />

      <div>
        <PageHero
          title="2027 Outlooks"
          subtitle={`${instCount} institutional and research outlooks. ${primaryCount} investor, founder, and analyst memos.`}
        />
        <div className="-mt-5">
          <AuthorByline socials />
        </div>
      </div>

      <p className="text-[16px] leading-[1.8] text-[#37352f]">
        Most institutional forecasts put US growth at 2.0% to 2.5% and Fed funds between 4.00% and 5.00%, with credit
        and macro desks flagging debt-funded AI spending. Most investors, founders, and analysts focus on agent teams,
        faster research, and cyber defense.
      </p>

      <section aria-label="2027 Outlooks data and diagrams" className="w-full">
        <Outlooks2027Hub data={dataset as Outlooks2027Dataset} />
      </section>
    </div>
  );
}
