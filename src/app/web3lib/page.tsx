import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { CATEGORIES } from '@/lib/web3-reports-data';
import { ReportLibrary } from '@/components/report-library';

export default function Web3ReportsPage() {
  let initialReports = [];
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'public/web3-reports-default.json'), 'utf8');
    initialReports = JSON.parse(raw).slice(0, 100);
  } catch { /* fallback to client fetch */ }
  return (
    <>
      <BreadcrumbSchema items={[{ name: 'Web3 Reports', url: 'https://veda.ng/web3lib' }]} />

      <div className="w-full space-y-6 pb-12">
        <div>
          <PageHero
            title="Web3 Reports Library"
            subtitle={
              <>
                Curated Web3 reports and live OpenAlex search.
                <br />
                <Link href="/stateofweb3" className="text-primary hover:underline">
                  State of Web3 essay
                </Link>
              </>
            }
          />
          <div className="-mt-3">
            <AuthorByline socials />
          </div>
        </div>

        <section aria-label="Web3 reports search" className="w-full">
          <ReportLibrary dataUrl="/web3-reports-data.json" categories={CATEGORIES} initialReports={initialReports} corpus="web3" />
        </section>
      </div>
    </>
  );
}