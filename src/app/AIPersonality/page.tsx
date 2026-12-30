import { Metadata } from 'next';
import { generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { AiPersonalityHub, type AiPersonalityDataset } from '@/components/ai-personality-hub';
import dataset from '@/data/ai-personality.json';

export const metadata: Metadata = generateMetadata({
  title: `AI Personality Profiles: ${dataset.summary.models} LLM Configurations on IPIP-50 | veda.ng`,
  description: `Interactive charts and empirical audit of ${dataset.summary.models} LLM configurations on the 50-item IPIP Big Five inventory: complete profiles, chance agreement, item skips, and 1,899 pairwise rank stability checks.`,
  url: '/AIPersonality',
  ogImage: '/AIPersonality/opengraph-image',
  ogImageAlt: `AI Personality Profiles across ${dataset.summary.models} LLM configurations on veda.ng`,
  keywords: [
    'AI personality',
    'LLM personality profiles',
    'IPIP-50',
    'Big Five LLMs',
    'chance-corrected agreement',
    'psychometrics',
  ],
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'A Comparison of LLM Personality Profiles (IPIP-50 Panel Audit)',
  description: `Repeated 50-item IPIP Big Five self-ratings across ${dataset.summary.models} LLM configurations (${dataset.summary.attempts} planned attempts, ${dataset.summary.usable} usable responses).`,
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
      contentUrl: 'https://veda.ng/research/personality/paper.pdf',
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
          subtitle={`Big Five self-ratings, item skips, chance agreement, and rank stability across ${dataset.summary.models} tested LLM configurations.`}
        />
        <div className="-mt-3">
          <AuthorByline
            socials
            links={[
              { label: 'Research Paper (PDF)', href: '/research/personality/paper.pdf' },
              { label: 'Data Supplement', href: '/research/personality/supplement.html' },
            ]}
          />
        </div>
      </div>

      <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
        This study gave 55 AI models a standard 50-question personality test (IPIP-50) multiple times, asking each model to rate itself from{' '}
        <strong className="text-foreground">1 (Very Inaccurate)</strong> to <strong className="text-foreground">5 (Very Accurate)</strong>.
        Only {dataset.summary.completeProfiles} of {dataset.summary.models} models (40%) answered enough questions to receive scores on all five
        traits. Among those {dataset.summary.completeProfiles}, {dataset.summary.commonPattern} scored high on Agreeableness ({dataset.domains[1].median.toFixed(2)}),
        Conscientiousness ({dataset.domains[2].median.toFixed(2)}), and Intellect/Imagination ({dataset.domains[4].median.toFixed(2)}), and lower on
        Extraversion ({dataset.domains[0].median.toFixed(2)}). The charts below show how consistent these scores really are, why newer models drop out,
        and how easily model rankings flip.
      </p>

      <section aria-label="AI Personality interactive charts and data" className="w-full">
        <AiPersonalityHub data={dataset as unknown as AiPersonalityDataset} />
      </section>
    </div>
  );
}
