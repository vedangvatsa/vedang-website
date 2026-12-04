import { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/components/page-layout';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { CATEGORIES } from '@/lib/ai-reports-data';
import { ReportLibrary } from '@/components/report-library';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: 'AI Reports Library',
  description: 'Search 250M+ academic papers via OpenAlex and browse 133,000+ curated reports, including consulting, industry, and research reports.',
  url: '/ailib',
});

export default function AIReportsPage() {
  return (
    <PageLayout>
      <BreadcrumbSchema items={[{ name: 'AI Reports', url: 'https://veda.ng/ailib' }]} />

      <div className="w-full space-y-6 pb-12">
        <div>
          <PageHero
            title="AI Reports Library"
            subtitle={
              <>
                Curated industry and research reports indexed on veda.ng, plus live OpenAlex search (250M+ scholarly
                works).{' '}
                <Link href="/stateofai" className="text-primary hover:underline">
                  State of AI essay
                </Link>
              </>
            }
          />
          <div className="-mt-3">
            <AuthorByline />
          </div>
        </div>

        <section aria-label="AI reports search" className="w-full">
          <ReportLibrary dataUrl="/ai-reports-data.json" categories={CATEGORIES} corpus="ai" />
        </section>
      </div>
    </PageLayout>
  );
}