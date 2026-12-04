import { Metadata } from 'next';
import { pageMetadata, generateMetadata } from '@/lib/metadata';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { HealthProtocolViews } from '@/components/health-protocol-views';
import { HEALTH_PROTOCOL_CREATORS_LABEL } from '@/lib/health-protocols-data';
import { BlueprintProtocolReference } from '@/components/health-protocols/blueprint-reference';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.healthProtocols.title,
  description: pageMetadata.healthProtocols.description,
  url: pageMetadata.healthProtocols.url,
  ogImage: '/health/opengraph-image',
  ogImageAlt: `Health Protocols: ${HEALTH_PROTOCOL_CREATORS_LABEL} transcript index on veda.ng`,
});

const datasetSchema = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: `Health Protocols from ${HEALTH_PROTOCOL_CREATORS_LABEL}`,
  description: `Timecoded health advice lines from ${HEALTH_PROTOCOL_CREATORS_LABEL} YouTube podcast videos (transcript index JSON). The Bryan Johnson Blueprint tables on the page are separate structured reference, not part of this dataset.`,
  url: 'https://veda.ng/health',
  creator: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
  distribution: {
    '@type': 'DataDownload',
    encodingFormat: 'application/json',
    contentUrl: 'https://veda.ng/health-protocols-data.json',
  },
  keywords: ['longevity', 'Huberman Lab', 'Peter Attia', 'Bryan Johnson', 'health protocols'],
};

export default function HealthProtocolsPage() {
  return (
    <div className="w-full space-y-6 pb-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datasetSchema) }} />
      <BreadcrumbSchema items={[{ name: 'Health Protocols', url: 'https://veda.ng/health' }]} />

      <div>
        <PageHero
          title="Health Protocols"
          subtitle={
            <>
              I indexed {HEALTH_PROTOCOL_CREATORS_LABEL}&apos;s podcast transcripts on YouTube for lines where they give
              health advice on air.
            </>
          }
        />
        <div className="-mt-3">
          <AuthorByline />
        </div>
      </div>

      <section id="protocols" aria-label="Protocol library" className="mx-auto w-full max-w-3xl">
        <HealthProtocolViews />
      </section>

      <section id="blueprint" aria-label="Bryan Johnson Blueprint reference" className="border-t border-border/30 pt-6">
        <p className="mx-auto mb-4 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
          The transcript index above is Huberman, Attia, and Johnson on YouTube podcasts. Below is a separate, structured summary
          of Johnson&apos;s published Blueprint routine (meals, training, supplements), with links to his docs and
          source clips.
        </p>
        <BlueprintProtocolReference />
      </section>

      <footer className="border-t border-border/30 pt-5 text-center">
        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-muted-foreground/60">
          Reference only, not medical advice. Not affiliated with Huberman Lab, Peter Attia, Bryan Johnson, Blueprint,
          or Kernel.
        </p>
      </footer>
    </div>
  );
}