import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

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

// Module-level in-memory cache to persist datasets across warm invocations in serverless environments
let aiCache: ReportEntry[] | null = null;
let web3Cache: ReportEntry[] | null = null;

async function getDataset(corpus: 'ai' | 'web3', requestUrl: string): Promise<ReportEntry[]> {
  const filename = corpus === 'web3' ? 'web3-reports-data.json' : 'ai-reports-data.json';
  const defaultFilename = corpus === 'web3' ? 'web3-reports-default.json' : 'ai-reports-default.json';
  const cache = corpus === 'web3' ? web3Cache : aiCache;
  if (cache) return cache;

  const filePath = path.join(process.cwd(), 'public', filename);
  let parsed: ReportEntry[] | null = null;
  if (fs.existsSync(filePath)) {
    const data = fs.readFileSync(filePath, 'utf8');
    parsed = JSON.parse(data) as ReportEntry[];
  } else {
    // Cloudflare Workers / edge fallback: fetch bundled static asset
    const res = await fetch(new URL(`/${defaultFilename}`, requestUrl));
    if (res.ok) {
      parsed = (await res.json()) as ReportEntry[];
    }
  }

  if (!parsed) {
    throw new Error(`${corpus.toUpperCase()} database file not found`);
  }
  if (corpus === 'web3') web3Cache = parsed;
  else aiCache = parsed;
  return parsed;
}

// Helper to parse dates like "Apr 2026", "2025", etc., for sorting
function parseDate(dateStr: string): Date {
  if (!dateStr) return new Date(0);
  
  const parsed = Date.parse(dateStr);
  if (!isNaN(parsed)) return new Date(parsed);
  
  const match = dateStr.match(/\d{4}/);
  if (match) {
    const year = parseInt(match[0], 10);
    const monthStr = dateStr.slice(0, 3).toLowerCase();
    const months: Record<string, number> = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };
    const month = months[monthStr] !== undefined ? months[monthStr] : 0;
    return new Date(year, month, 1);
  }
  
  return new Date(0);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim().toLowerCase() || '';
  const category = searchParams.get('category')?.trim() || '';
  const corpus = (searchParams.get('corpus') || 'ai') as 'ai' | 'web3';
  const sort = searchParams.get('sort') || 'citations'; // 'citations' | 'date'
  const type = searchParams.get('type') || ''; // 'paper' | 'report' | 'framework'
  const yearRange = searchParams.get('yearRange') || ''; // '2025-2026' | '2023-2024' | '2020-2022' | 'earlier'
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = Math.min(parseInt(searchParams.get('limit') || '100', 10), 500);

  try {
    const data = await getDataset(corpus, request.url);

    // Apply filters
    let results = [...data]; // Copy the cache array to avoid in-memory mutations

    // Filter by category (exact match)
    if (category) {
      results = results.filter(item => item.category === category);
    }

    // Filter by document type grouping
    if (type) {
      const typeLower = type.toLowerCase();
      if (typeLower === 'paper') {
        results = results.filter(item => {
          const itemType = item.type?.toLowerCase() || '';
          return ['paper', 'preprint', 'thesis', 'book'].includes(itemType);
        });
      } else if (typeLower === 'report') {
        results = results.filter(item => {
          const itemType = item.type?.toLowerCase() || '';
          return ['report', 'analysis', 'survey', 'white paper'].includes(itemType);
        });
      } else if (typeLower === 'framework') {
        results = results.filter(item => {
          const itemType = item.type?.toLowerCase() || '';
          return ['framework', 'guidance', 'standard'].includes(itemType);
        });
      }
    }

    // Filter by year range
    if (yearRange) {
      results = results.filter(item => {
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

    // Filter by query (multi-word match)
    if (query) {
      const queryTerms = query.split(/\s+/).filter(Boolean);
      results = results.filter(item => {
        const title = item.title.toLowerCase();
        const source = item.source.toLowerCase();
        const desc = item.description?.toLowerCase() || '';
        
        // Every term must be present in at least one of the fields
        return queryTerms.every(term => 
          title.includes(term) || source.includes(term) || desc.includes(term)
        );
      });
    }

    // Apply sorting
    if (sort === 'date') {
      results.sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime());
    } else {
      // Default: sort by citations descending, then date descending
      results.sort((a, b) => {
        const citDiff = (b.citations || 0) - (a.citations || 0);
        if (citDiff !== 0) return citDiff;
        return parseDate(b.date).getTime() - parseDate(a.date).getTime();
      });
    }

    const total = results.length;
    const startIndex = (page - 1) * limit;
    const paginatedResults = results.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      results: paginatedResults,
      total,
      page,
      limit,
    });
  } catch (error: any) {
    console.error('Local search error:', error);
    return NextResponse.json(
      { error: 'Failed to search local reports', details: error.message },
      { status: 500 }
    );
  }
}
