export type ViralPlatform = 'x' | 'reddit';

export interface ViralRedditPost {
  id: string;
  title: string;
  subreddit: string;
  author: string;
  score: number;
  comments: number;
  created: string;
  type: string;
  url: string;
  flair: string | null;
  nsfw: boolean;
  excerpt?: string;
}

export interface ViralRedditMeta {
  syncedAt: string;
  totalPosts: number;
  totalSubreddits: number;
  tier200k: number;
  maxScore: number;
  subreddits: { name: string; count: number }[];
}

export interface ViralXPost {
  id: string;
  handle: string;
  name: string;
  text: string;
  postedAt: string;
  likes: number;
  reposts: number;
  replies: number;
  multiple: number;
  baselineMedian: number;
  industry: string | null;
  format: string | null;
  avatarUrl: string | null;
  media: { type: string; url: string }[];
  isQuote: boolean;
  topics: string[];
  url: string;
}

export interface ViralXMeta {
  syncedAt: string;
  totalPosts: number;
  industries: { name: string; count: number }[];
}

export function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1_000)}k`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export function formatXMultiple(m: number): string {
  return m >= 100 ? `${Math.round(m).toLocaleString('en-US')}x` : `${m.toFixed(1).replace(/\.0$/, '')}x`;
}

export function formatBaseline(m: number): string {
  return m < 10 ? '<10' : formatCompactCount(Math.round(m));
}

export function cleanTweetText(t: string): string {
  return String(t || '').replace(/\s*https:\/\/t\.co\/\S+\s*$/g, '').trim();
}
