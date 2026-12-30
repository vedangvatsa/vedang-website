import { Metadata } from 'next';
import { generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { AiPersonalityHub, type AiPersonalityDataset } from '@/components/ai-personality-hub';
import dataset from '@/data/ai-personality.json';

export const metadata: Metadata = generateMetadata({
  title: `AI Personality Profiles: ${dataset.summary.models} Tested AI Models | veda.ng`,
  description: `Compare Big Five personality scores across ${dataset.summary.models} tested AI models on the 50-question IPIP-50 test, explore individual model profiles, and see why 33 models did not receive all five scores.`,
  url: '/AIPersonality',
  ogImage: '/AIPersonality/opengraph-image',
  ogImageAlt: `AI Personality Profiles across ${dataset.summary.models} tested AI models on veda.ng`,
  keywords: [
    'AI personality',
    'LLM personality profiles',
    'IPIP-50',
    'Big Five AI models',
    'compare LLM personalities',
    'AI psychometrics',
  ],
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'AI Personality Profiles: 55 Tested AI Models (IPIP-50)',
  description: `Big Five personality test results across ${dataset.summary.models} AI models on the 50-question IPIP-50 inventory.`,
  url: 'https://veda.ng/AIPersonality',
  datePublished: '2026-10-17',
  dateModified: '2026-12-31',
  isAccessibleForFree: true,
  inLanguage: 'en',
  license: {
    '@type': 'CreativeWork',
    name: 'All Rights Reserved - No reproduction or redistribution without prior written permission.',
    url: 'https://veda.ng/privacy',
  },
  creator: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng/about' },
  distribution: [
    {
      '@type': 'DataDownload',
      encodingFormat: 'application/pdf',
      contentUrl: 'https://veda.ng/AIPersonality.pdf',
      name: 'Research Paper (PDF)',
    },
    {
      '@type': 'DataDownload',
      encodingFormat: 'text/csv',
      contentUrl: 'https://veda.ng/research/personality/reported-profiles.csv',
      name: 'Reported Profiles CSV',
    },
  ],
};

export default function AiPersonalityPage() {
  return (
    <div className="w-full space-y-6 pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }}
      />
      <BreadcrumbSchema items={[{ name: 'AI Personality', url: 'https://veda.ng/AIPersonality' }]} />

      <div>
        <PageHero
          title="AI Personality Profiles"
          subtitle={`Big Five personality scores across ${dataset.summary.models} tested AI models.`}
        />
        <div className="-mt-3">
          <AuthorByline
            socials
            links={[
              { label: 'Research Paper (PDF)', href: '/AIPersonality.pdf' },
              { label: 'Data Supplement', href: '/research/personality/supplement.html' },
            ]}
          />
        </div>
      </div>

      <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
        {dataset.summary.models} AI models took a 50-question Big Five personality test (1–5 scale). Only {dataset.summary.completeProfiles} (40%)
        answered enough questions for all five scores; {dataset.summary.commonPattern} of them scored high on Agreeableness ({dataset.domains[1].median.toFixed(2)}),
        Conscientiousness ({dataset.domains[2].median.toFixed(2)}), and Intellect ({dataset.domains[4].median.toFixed(2)}), and lower on Extraversion ({dataset.domains[0].median.toFixed(2)}).
      </p>

      <section aria-label="AI Personality interactive charts and data" className="w-full">
        <AiPersonalityHub data={dataset as unknown as AiPersonalityDataset} />
      </section>
    </div>
  );
}
