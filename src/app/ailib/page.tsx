import Link from 'next/link';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { CATEGORIES } from '@/lib/ai-reports-data';
import { ReportLibrary } from '@/components/report-library';

export default function AIReportsPage() {
  return (
    <>
      <BreadcrumbSchema items={[{ name: 'AI Reports', url: 'https://veda.ng/ailib' }]} />

      <div className="w-full space-y-6 pb-12">
        <div>
          <PageHero
            title="AI Reports Library"
            subtitle={
              <>
                Curated AI reports and live OpenAlex search.{' '}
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

        <section aria-label="AI reports search" className="mx-auto w-full max-w-3xl">
          <ReportLibrary dataUrl="/ai-reports-data.json" categories={CATEGORIES} corpus="ai" />
        </section>
      </div>
    </>
  );
}