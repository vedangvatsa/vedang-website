import fs from 'fs';
import path from 'path';
import Link from 'next/link';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { PageHero } from '@/components/page-hero';
import { AI_LIBRARY_CATEGORIES } from '@/lib/report-category-buckets';
import { ReportLibrary } from '@/components/report-library';

export default function AIReportsPage() {
  let initialReports = [];
  try {
    const parsed = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'public/ai-reports-default.json'), 'utf8'));
    initialReports = parsed.slice(0, 100);
  } catch { /* fallback to client fetch */ }
  return (
    <>
      <BreadcrumbSchema items={[{ name: 'AI Reports', url: 'https://veda.ng/ailib' }]} />

      <div className="w-full space-y-6 pb-12">
        <div>
          <PageHero
            title="AI Reports Library"
            subtitle={
              <Link href="/stateofai" className="text-primary hover:underline">
                State of AI
              </Link>
            }
          />
          <div className="-mt-3">
            <AuthorByline socials />
          </div>
        </div>

        <section aria-label="AI reports search" className="w-full">
          <ReportLibrary dataUrl="/ai-reports-data.json" categories={[...AI_LIBRARY_CATEGORIES]} initialReports={initialReports} corpus="ai" />
        </section>
      </div>
    </>
  );
}