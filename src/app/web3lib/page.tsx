import { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/components/page-layout';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { CATEGORIES } from '@/lib/web3-reports-data';
import { ReportLibrary } from '@/components/report-library';
import { generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: 'Web3 Reports Library',
  description: 'Search 250M+ academic papers via OpenAlex and browse 100,000+ curated blockchain and Web3 reports, including consulting and industry analyses.',
  url: '/web3lib',
});

export default function Web3ReportsPage() {
  return (
    <PageLayout>
      <BreadcrumbSchema items={[{ name: 'Web3 Reports', url: 'https://veda.ng/web3lib' }]} />

      <div className="w-full space-y-6 pb-12">
        <div>
          <PageHero
            title="Web3 Reports Library"
            subtitle={
              <>
                Curated blockchain and Web3 industry reports, plus live search of 250M+ papers via OpenAlex.{' '}
                <Link href="/stateofweb3" className="text-primary hover:underline">
                  State of Web3 essay
                </Link>
              </>
            }
          />
          <div className="-mt-3">
            <AuthorByline />
          </div>
        </div>

        <section aria-label="Web3 reports search" className="mx-auto w-full max-w-4xl">
          <ReportLibrary dataUrl="/web3-reports-data.json" categories={CATEGORIES} corpus="web3" />
        </section>
      </div>
    </PageLayout>
  );
}