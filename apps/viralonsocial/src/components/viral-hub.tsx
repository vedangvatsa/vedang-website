'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { ViralRedditExplorer } from '@/components/viral-reddit-explorer';
import { ViralXExplorer } from '@/components/viral-x-explorer';
import { viralPanelClass, viralTabClass } from '@/components/viral/viral-panel-styles';
import type { ViralPlatform } from '@/lib/viral';

function platformFromParam(raw: string | null): ViralPlatform {
  return raw === 'reddit' ? 'reddit' : 'x';
}

type ViralHubProps = {
  /** Path for tab navigation (default `/` on viralonsocial.xyz). */
  basePath?: string;
};

export function ViralHub({ basePath = '/' }: ViralHubProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const platform = platformFromParam(searchParams.get('platform'));
  const path = basePath.endsWith('/') && basePath.length > 1 ? basePath.slice(0, -1) : basePath;

  function setPlatform(next: ViralPlatform) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'x') params.delete('platform');
    else params.set('platform', 'reddit');
    const q = params.toString();
    router.replace(q ? `${path}?${q}` : path, { scroll: false });
  }

  return (
    <div className={viralPanelClass}>
      <div className="border-b border-[#e3e3e0] px-4 pt-2 dark:border-zinc-800 sm:px-5">
        <div className="flex min-w-0 overflow-x-auto whitespace-nowrap scrollbar-none" role="tablist" aria-label="Platform">
          <button
            type="button"
            role="tab"
            id="viral-tab-x"
            aria-selected={platform === 'x'}
            aria-controls="viral-panel-x"
            onClick={() => setPlatform('x')}
            className={viralTabClass(platform === 'x')}
          >
            X
          </button>
          <button
            type="button"
            role="tab"
            id="viral-tab-reddit"
            aria-selected={platform === 'reddit'}
            aria-controls="viral-panel-reddit"
            onClick={() => setPlatform('reddit')}
            className={viralTabClass(platform === 'reddit')}
          >
            Reddit
          </button>
        </div>
      </div>

      <div
        role="tabpanel"
        id={platform === 'x' ? 'viral-panel-x' : 'viral-panel-reddit'}
        aria-labelledby={platform === 'x' ? 'viral-tab-x' : 'viral-tab-reddit'}
      >
        {platform === 'x' ? <ViralXExplorer /> : <ViralRedditExplorer />}
      </div>
    </div>
  );
}