'use client';

import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Search, MoveUpRight, Loader2, X, ChevronDown } from 'lucide-react';

interface ReportEntry {
  title: string;
  source: string;
  url: string;
  date: string;
  category: string;
  type: string;
  description?: string;
  citations?: number;
}

interface ReportLibraryProps {
  dataUrl: string;
  categories: string[];
  manualReports?: ReportEntry[];
  corpus?: 'ai' | 'web3';
}

const CHUNK = 50;
const DEBOUNCE_MS = 400;

const parseClientDate = (dateStr: string): number => {
  if (!dateStr) return 0;
  const match = dateStr.match(/\d{4}/);
  if (match) {
    const year = parseInt(match[0], 10);
    const monthStr = dateStr.slice(0, 3).toLowerCase();
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };
    const month = months[monthStr] !== undefined ? months[monthStr] : 0;
    return new Date(year, month, 1).getTime();
  }
  return 0;
};

export function ReportLibrary({ dataUrl, categories, corpus = 'ai' }: ReportLibraryProps) {
  const [defaultReports, setDefaultReports] = useState<ReportEntry[]>([]);
  const [defaultLoading, setDefaultLoading] = useState(true);
  const [apiLoading, setApiLoading] = useState(false);
  
  const [searchMode, setSearchMode] = useState<'curated' | 'academic'>('curated');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [docType, setDocType] = useState('');
  const [yearRange, setYearRange] = useState('');
  const [sort, setSort] = useState<'citations' | 'date'>('citations');
  
  // Search pagination states
  const [results, setResults] = useState<ReportEntry[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  
  // Local pagination limit for default reports list
  const [visibleLimit, setVisibleLimit] = useState(CHUNK);
  
  const sentinelRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Load default lightweight reports on mount
  useEffect(() => {
    setDefaultLoading(true);
    const defaultUrl = dataUrl.replace('-data.json', '-default.json');
    fetch(defaultUrl)
      .then(res => res.json())
      .then((data: ReportEntry[]) => {
        setDefaultReports(data);
        setDefaultLoading(false);
      })
      .catch(() => {
        setDefaultLoading(false);
      });
  }, [dataUrl]);

  // Sort and filter default list client-side
  const processedDefaultReports = useMemo(() => {
    let reports = [...defaultReports];
    
    // Filter by type
    if (docType) {
      const typeLower = docType.toLowerCase();
      if (typeLower === 'paper') {
        reports = reports.filter(item => ['paper', 'preprint', 'thesis', 'book'].includes(item.type?.toLowerCase() || ''));
      } else if (typeLower === 'report') {
        reports = reports.filter(item => ['report', 'analysis', 'survey', 'white paper'].includes(item.type?.toLowerCase() || ''));
      } else if (typeLower === 'framework') {
        reports = reports.filter(item => ['framework', 'guidance', 'standard'].includes(item.type?.toLowerCase() || ''));
      }
    }
    
    // Filter by year range
    if (yearRange) {
      reports = reports.filter(item => {
        const itemYearMatch = item.date.match(/\d{4}/);
        if (!itemYearMatch) return yearRange === 'earlier';
        const itemYear = parseInt(itemYearMatch[0], 10);
        if (yearRange === '2025-2026') return itemYear >= 2025;
        if (yearRange === '2023-2024') return itemYear >= 2023 && itemYear <= 2024;
        if (yearRange === '2020-2022') return itemYear >= 2020 && itemYear <= 2022;
        if (yearRange === 'earlier') return itemYear < 2020;
        return true;
      });
    }

    // Sort
    if (sort === 'date') {
      return reports.sort((a, b) => parseClientDate(b.date) - parseClientDate(a.date));
    }
    return reports.sort((a, b) => {
      const citDiff = (b.citations || 0) - (a.citations || 0);
      if (citDiff !== 0) return citDiff;
      return parseClientDate(b.date) - parseClientDate(a.date);
    });
  }, [defaultReports, sort, docType, yearRange]);

  // Debounced search trigger (local or OpenAlex)
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    // If no search/filter active on Curated tab, use the default reports
    if (!query && !category && !docType && !yearRange && searchMode === 'curated') {
      setResults([]);
      setTotalCount(0);
      setPage(1);
      setHasMore(false);
      setApiLoading(false);
      return;
    }

    // For Academic tab, require at least 3 characters to search
    if (searchMode === 'academic' && (!query || query.length < 3)) {
      setResults([]);
      setTotalCount(0);
      setPage(1);
      setHasMore(false);
      setApiLoading(false);
      return;
    }

    setApiLoading(true);
    setPage(1); // Reset page to 1 for new queries

    const executeSearch = async () => {
      try {
        let url = '';
        if (searchMode === 'curated') {
          url = `/api/reports/local-search?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}&type=${encodeURIComponent(docType)}&yearRange=${encodeURIComponent(yearRange)}&sort=${sort}&page=1&limit=${CHUNK}`;
        } else {
          url = `/api/reports/search?q=${encodeURIComponent(query)}&page=1&limit=${CHUNK}`;
        }

        const res = await fetch(url);
        if (!res.ok) throw new Error('Search failed');
        const data = await res.json();
        
        const newResults = data.results || [];
        setResults(newResults);
        setTotalCount(data.total || 0);
        setHasMore(newResults.length < (data.total || 0));
      } catch (err) {
        console.error('Search error:', err);
        setResults([]);
        setTotalCount(0);
        setHasMore(false);
      } finally {
        setApiLoading(false);
      }
    };

    debounceRef.current = setTimeout(executeSearch, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, category, docType, yearRange, sort, searchMode, dataUrl]);

  // Server-side next page loading
  const fetchNextPage = useCallback(async () => {
    if (apiLoading || !hasMore) return;
    
    setApiLoading(true);
    const nextPage = page + 1;
    
    try {
      let url = '';
      if (searchMode === 'curated') {
        url = `/api/reports/local-search?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}&type=${encodeURIComponent(docType)}&yearRange=${encodeURIComponent(yearRange)}&sort=${sort}&page=${nextPage}&limit=${CHUNK}`;
      } else {
        url = `/api/reports/search?q=${encodeURIComponent(query)}&page=${nextPage}&limit=${CHUNK}`;
      }

      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to load next page');
      const data = await res.json();
      
      const newResults = data.results || [];
      setResults(prev => [...prev, ...newResults]);
      setPage(nextPage);
      
      const total = data.total || totalCount;
      setTotalCount(total);
      setHasMore(results.length + newResults.length < total);
    } catch (err) {
      console.error('Fetch next page error:', err);
    } finally {
      setApiLoading(false);
    }
  }, [page, apiLoading, hasMore, query, category, searchMode, corpus, sort, docType, yearRange, results.length, totalCount]);

  // Check if default view is active
  const isDefaultActive = !query && !category && !docType && !yearRange && searchMode === 'curated';

  // Infinite scroll intersection callback
  const loadMore = useCallback(() => {
    if (isDefaultActive) {
      // Local slicing for default view
      setVisibleLimit(prev => Math.min(prev + CHUNK, processedDefaultReports.length));
    } else {
      // Server-side page fetching for search/filter mode
      fetchNextPage();
    }
  }, [isDefaultActive, processedDefaultReports.length, fetchNextPage]);

  // Setup observer for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: '400px' }
    );
    
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  // Compute what list to display
  const visibleItems = useMemo(() => {
    if (isDefaultActive) {
      return processedDefaultReports.slice(0, visibleLimit);
    }
    return results;
  }, [isDefaultActive, processedDefaultReports, visibleLimit, results]);

  // Compute total counts
  const totalCountDisplay = useMemo(() => {
    if (isDefaultActive) {
      return processedDefaultReports.length;
    }
    return totalCount;
  }, [isDefaultActive, processedDefaultReports.length, totalCount]);

  // Reset local list pagination on search reset
  useEffect(() => {
    setVisibleLimit(CHUNK);
  }, [query, category, searchMode, docType, yearRange]);

  // Reset all filters helper
  const resetFilters = () => {
    setQuery('');
    setCategory('');
    setDocType('');
    setYearRange('');
    setSort('citations');
  };

  const curatedCountLabel = corpus === 'ai' ? '133k' : '100k';

  if (defaultLoading) {
    return (
      <div className="overflow-hidden rounded-[3px] border border-[#e3e3e0] bg-white dark:border-zinc-800 dark:bg-zinc-900/10">
        <div
          className="flex min-h-[10rem] flex-col items-center justify-center px-4 py-10"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="mb-3 h-6 w-6 animate-spin text-muted-foreground/60" aria-hidden />
          <p className="text-xs font-medium text-muted-foreground">Loading library…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[3px] border border-[#e3e3e0] bg-white dark:border-zinc-800 dark:bg-zinc-900/10">
      <div
        className="flex overflow-x-auto whitespace-nowrap scrollbar-none border-b border-[#e3e3e0] px-4 pt-2 dark:border-zinc-800 sm:px-5"
        role="tablist"
        aria-label="Report search mode"
      >
        <button
          type="button"
          role="tab"
          aria-selected={searchMode === 'curated'}
          onClick={() => {
            setSearchMode('curated');
            resetFilters();
          }}
          className={`mr-5 shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            searchMode === 'curated'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Curated Database <span className="text-xs font-normal opacity-70">({curatedCountLabel})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={searchMode === 'academic'}
          onClick={() => {
            setSearchMode('academic');
            resetFilters();
          }}
          className={`shrink-0 border-b-2 -mb-px px-1 pb-2 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${
            searchMode === 'academic'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          Academic Search <span className="text-xs font-normal opacity-70">(250M+)</span>
        </button>
      </div>

      <p className="border-b border-[#e3e3e0] px-4 py-3 text-center text-xs leading-relaxed text-muted-foreground dark:border-zinc-800 sm:px-5">
        <span className="font-medium text-foreground/80">Curated Database</span>: {corpus === 'ai' ? 'AI' : 'Web3'}{' '}
        reports and papers Vedang indexed on veda.ng (metadata often from OpenAlex).{' '}
        <span className="font-medium text-foreground/80">Academic Search</span>: live queries to the public OpenAlex
        API, not a static local list. Each row links to the original publisher or DOI; veda.ng does not host full
        texts.
      </p>

      <div className="space-y-3 px-4 pb-4 pt-3 sm:px-5">
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              searchMode === 'curated'
                ? `Search ${category || 'curated reports'}…`
                : 'Search papers (3+ characters)…'
            }
            className="w-full rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-10 pr-10 text-sm focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {searchMode === 'curated' && (
            <>
              <div className="relative w-full min-w-[140px] sm:flex-1">
                <label htmlFor="report-category-filter" className="sr-only">
                  Category
                </label>
                <select
                  id="report-category-filter"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full cursor-pointer appearance-none rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-3.5 pr-9 text-xs font-semibold focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900/10"
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/70" aria-hidden />
              </div>

              <div className="relative w-full min-w-[140px] sm:flex-1">
                <label htmlFor="report-type-filter" className="sr-only">
                  Document type
                </label>
                <select
                  id="report-type-filter"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full cursor-pointer appearance-none rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-3.5 pr-9 text-xs font-semibold focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900/10"
                >
                  <option value="">All types</option>
                  <option value="report">Industry reports</option>
                  <option value="paper">Papers and books</option>
                  <option value="framework">Guidelines and standards</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/70" aria-hidden />
              </div>

              <div className="relative w-full min-w-[120px] sm:w-auto sm:max-w-[10rem]">
                <label htmlFor="report-year-filter" className="sr-only">
                  Year range
                </label>
                <select
                  id="report-year-filter"
                  value={yearRange}
                  onChange={(e) => setYearRange(e.target.value)}
                  className="w-full cursor-pointer appearance-none rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-3.5 pr-9 text-xs font-semibold focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900/10"
                >
                  <option value="">All years</option>
                  <option value="2025-2026">2025-2026</option>
                  <option value="2023-2024">2023-2024</option>
                  <option value="2020-2022">2020-2022</option>
                  <option value="earlier">Before 2020</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/70" aria-hidden />
              </div>

              <div className="relative w-full min-w-[120px] sm:w-auto sm:max-w-[11rem]">
                <label htmlFor="report-sort" className="sr-only">
                  Sort order
                </label>
                <select
                  id="report-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as 'citations' | 'date')}
                  className="w-full cursor-pointer appearance-none rounded-[3px] border border-[#e3e3e0] bg-white py-2 pl-3.5 pr-9 text-xs font-semibold focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 dark:border-zinc-800 dark:bg-zinc-900/10"
                >
                  <option value="citations">Most cited</option>
                  <option value="date">Newest</option>
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/70" aria-hidden />
              </div>
            </>
          )}

          {(query || category || docType || yearRange || sort !== 'citations') && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex w-full shrink-0 items-center justify-center gap-1.5 rounded-[3px] border border-[#e3e3e0] px-3 py-2 text-xs font-semibold transition-colors hover:bg-muted/40 dark:border-zinc-800 sm:w-auto"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {isDefaultActive
            ? `Showing ${visibleItems.length} of ${totalCountDisplay.toLocaleString()} top curated`
            : visibleItems.length > 0
              ? `${visibleItems.length} of ${totalCountDisplay.toLocaleString()} matches`
              : null}
        </span>
        {apiLoading ? (
          <span className="inline-flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden />
            Searching…
          </span>
        ) : null}
      </div>

      {/* Academic Search Instructions */}
      {searchMode === 'academic' && (!query || query.length < 3) && (
        <p className="py-8 text-center text-xs leading-relaxed text-muted-foreground">
          OpenAlex search: enter at least 3 characters in the box above.
        </p>
      )}

      {visibleItems.length === 0 && !apiLoading && (searchMode !== 'academic' || (query && query.length >= 3)) && (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No matches{query ? ` for “${query}”` : ''}. Try clearing filters.
        </p>
      )}

      {visibleItems.length > 0 && (
        <div className="divide-y divide-border/30">
          {visibleItems.map((item, i) => (
            <Link
              key={`${item.url}-${i}`}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group block py-2.5 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold leading-snug text-foreground group-hover:text-primary line-clamp-2">
                  {item.title}
                </h3>
                <MoveUpRight
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/50 group-hover:text-primary"
                  aria-hidden
                />
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                {item.category ? <span className="font-medium text-primary">{item.category}</span> : null}
                {item.source ? <span>{item.source}</span> : null}
                {item.date ? <span className="font-mono">{item.date}</span> : null}
                {item.type ? <span>{item.type}</span> : null}
                {item.citations !== undefined && item.citations > 0 ? (
                  <span>{item.citations.toLocaleString()} citations</span>
                ) : null}
              </p>
              {item.description ? (
                <p className="mt-1 text-xs leading-snug text-muted-foreground line-clamp-1">{item.description}</p>
              ) : null}
            </Link>
          ))}
        </div>
      )}

      {((isDefaultActive && visibleLimit < processedDefaultReports.length) || hasMore) && (
        <div ref={sentinelRef} className="flex justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground/40" aria-hidden />
        </div>
      )}
      </div>
    </div>
  );
}
