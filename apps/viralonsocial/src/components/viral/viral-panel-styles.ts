/** Shared chrome matching health protocol library on veda.ng */
export const viralPanelClass =
  'overflow-hidden rounded-[3px] border border-[#e3e3e0] bg-white dark:border-zinc-800 dark:bg-zinc-900/10';

export const viralInputClass =
  'w-full pl-10 pr-10 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-sm focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors';

export const viralSelectClass =
  'w-full pl-3.5 pr-9 py-2 rounded-[3px] border border-[#e3e3e0] dark:border-zinc-800 bg-white dark:bg-zinc-900/10 text-xs font-semibold text-foreground/90 appearance-none cursor-pointer focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors';

export const viralTabClass = (active: boolean) =>
  `mr-5 shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
    active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
  }`;