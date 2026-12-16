import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { ViralHub } from '@/components/viral-hub';

export default function HomePage() {
  return (
    <main id="main" className="content-width pb-8 pt-10 sm:pt-14">
      <header className="mb-8 space-y-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Viral on Social</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Outlier posts on X and high-score Reddit threads in one place. Data is rebuilt locally; nothing here is live
          platform counts.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="flex min-h-[16rem] items-center justify-center rounded-[3px] border border-[#e3e3e0] bg-white">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground/60" aria-hidden />
          </div>
        }
      >
        <ViralHub />
      </Suspense>
    </main>
  );
}
