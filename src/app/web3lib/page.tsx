import { Metadata } from 'next';
import Link from 'next/link';
import { PageLayout } from '@/components/page-layout';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { CATEGORIES } from '@/lib/web3-reports-data';
import { ReportLibrary } from '@/components/report-library';
import { pageMetadata, generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.web3Reports.title,
  description: pageMetadata.web3Reports.description,
  url: pageMetadata.web3Reports.url,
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
                Curated blockchain and Web3 reports indexed on veda.ng, plus live OpenAlex search (250M+ scholarly
                works).{' '}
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

        <section aria-label="Web3 reports search" className="w-full">
          <ReportLibrary dataUrl="/web3-reports-data.json" categories={CATEGORIES} corpus="web3" />
        </section>
      </div>
    </PageLayout>
  );
}