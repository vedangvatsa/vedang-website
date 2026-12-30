'use client';

import { useState, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { PageLayout } from '@/components/page-layout';
import { PageHero } from '@/components/page-hero';
import { AuthorByline } from '@/components/author-byline';
import { Button } from '@/components/ui/button';
import { StatusPill } from '@/components/ui/status-pill';
import { CodeBlock } from '@/components/ui/code-block';
import { LeaderboardSection } from '@/components/scan/leaderboard';
import { copyText } from '@/lib/copy-text';
import { cn } from '@/lib/utils';
import { ScanResult, CheckResult, LayerScore } from '@/lib/scanner/types';

// ─── Constants ───────────────────────────────────────────────────────────────

const PRESETS = [
  { name: 'hashtagweb3.com', url: 'https://hashtagweb3.com' },
  { name: 'stripe.com', url: 'https://stripe.com' },
  { name: 'github.com', url: 'https://github.com' },
  { name: 'anthropic.com', url: 'https://anthropic.com' },
  { name: 'cloudflare.com', url: 'https://cloudflare.com' },
];

const SCAN_STEPS = [
  'Probing robots.txt AI bot policies...',
  'Checking llms.txt and ARD catalogs...',
  'Testing markdown negotiation & URL twins...',
  'Inspecting no-JS fallback and SSR payload...',
  'Testing MCP endpoints...',
  'Auditing OpenAPI schemas & examples...',
  'Verifying HTTPS, HSTS, and CSP...',
  'Inspecting JSON-LD entity graph...',
  'Checking micropayments & payment headers...',
  'Computing scores across 120 checks...',
];

const LAYER_LABELS: Record<string, string> = {
  all: 'All',
  discovery: 'Discovery',
  access: 'Access',
  usability: 'Usability & Interaction',
  security: 'Security & Authorization',
  seo: 'Content & Structured Data',
  payments: 'Commerce',
};

const MASTER_PROMPT = `# AI & Web Readiness - Master Implementation Prompt
# Paste into Claude, ChatGPT, Cursor, or your AI coding agent

You are an expert full-stack engineer and AI web readiness architect.
Audit and upgrade our web application to achieve 100/100 on https://veda.ng/scan.

Our website URL: [PASTE YOUR URL]
Our tech stack: [e.g. Next.js / Astro / Django / FastAPI / Express]

Implement the 6 operational lifecycle layers defined by the 100,000-domain AI Agent Readiness census:

1. DISCOVERY - Standardized machine entry points: robots.txt AI bot directives (RFC 9309),
   /llms.txt, /llms-full.txt, RFC 9727 API discovery catalogs (/.well-known/api-catalog),
   Agent Resource Discovery manifests (/.well-known/ard.json), /.well-known/agents.json,
   XML sitemaps (sitemap.xml), and syndication feeds (RSS/Atom).

2. ACCESS - Reliable transport & content ingestion: HTTP 200 delivery, UTF-8 charset declarations,
   Markdown content negotiation (Accept: text/markdown), alternate .md representations,
   SSR / clean text extraction without requiring JavaScript execution, and RFC 9457 Problem Details.

3. USABILITY & INTERACTION - Browser controls & machine interfaces: Accessible computed control names
   and form field labels across interactive DOM elements, streamable HTTP Model Context Protocol (MCP)
   servers (/.well-known/mcp), OpenAPI 3.1 specifications (/openapi.json) with concrete examples,
   idempotency keys, dry-run flags, pagination parameters, and Agent-to-Agent (A2A) cards.

4. SECURITY & AUTHORIZATION - Verified transport & access delegation: Valid TLS certificates,
   HTTP Strict Transport Security (HSTS preload), Content Security Policy (CSP),
   RFC 9116 security contacts (/.well-known/security.txt), and OAuth 2.0 authorization server
   metadata (RFC 8414 /.well-known/oauth-authorization-server) with PKCE S256.

5. CONTENT & STRUCTURED DATA - Semantic entity extraction: Distinct document titles, HTML5 landmarks,
   language tags, resolvable canonical links, and expanded Schema.org JSON-LD entity graphs
   (Organization, WebSite, Article, BreadcrumbList) with author E-E-A-T credentials.

6. COMMERCE - Autonomous machine transactions: Structured Schema.org Offer pricing and uppercase
   currency declarations, RFC payment requirement headers (HTTP 402 / x402 / L402),
   Universal Commerce Protocol (UCP) discovery, and explicit machine terms of service (/terms-of-use.md).

Provide exact code files, server configuration, and curl verification commands.`;

// ─── Prompt generators ───────────────────────────────────────────────────────

const FIX_TEMPLATE_RULES = `Rules for every code block:
- Treat it as a template. Rewrite names, descriptions, emails, and links so they match this site.
- Do not invent pages, products, mailboxes, or policies that are not already true.
- Do not add a framework the site does not already use. Prefer static files and response headers.
- Only publish machine endpoints (MCP, OpenAPI, auth, payment) that this site will actually serve.`;

function formatCheckForPrompt(check: CheckResult, index: number): string {
  let p = `\n${index}. [${check.layer.toUpperCase()}] ${check.name}\n`;
  p += `   Issue: ${check.details}\n`;
  if (check.why) p += `   Why: ${check.why}\n`;
  if (check.recommendation) p += `   Fix: ${check.recommendation}\n`;
  if (check.fixSnippet) {
    const label = check.fixSnippet.filename || check.fixSnippet.language || 'code';
    p += `   Template (${label}). Rewrite it for this site before publishing:\n`;
    p += `   \`\`\`${check.fixSnippet.language || ''}\n${check.fixSnippet.code}\n\`\`\`\n`;
  }
  if (check.referenceUrl) p += `   Spec: ${check.referenceUrl}\n`;
  return p;
}

function generateCheckPrompt(check: CheckResult, domain: string): string {
  let p = `You are an expert full-stack developer fixing an agentic readiness issue on ${domain}.\n\n`;
  p += `### Issue: [${check.layer.toUpperCase()}] ${check.name}\n`;
  p += `- Status: ${check.status.toUpperCase()}\n`;
  p += `- Current Finding: ${check.details}\n`;
  if (check.why) p += `- Why this matters for AI/LLMs: ${check.why}\n`;
  if (check.recommendation) p += `- Recommended Fix: ${check.recommendation}\n`;
  if (check.fixSnippet) {
    const label = check.fixSnippet.filename || check.fixSnippet.language || 'code';
    p += `\n### Template (${label}). Rewrite it for this site before publishing:\n\`\`\`${check.fixSnippet.language || ''}\n${check.fixSnippet.code}\n\`\`\`\n`;
  }
  if (check.referenceUrl) p += `\n- Technical Specification: ${check.referenceUrl}\n`;
  p += `\n### Instructions:\n`;
  p += `1. Review the codebase and apply this with the stack the site already uses.\n`;
  p += `2. Implement the fix with no syntax, lint, or build errors.\n`;
  p += `3. Provide verification curl commands against the live origin.\n\n`;
  p += FIX_TEMPLATE_RULES;
  return p;
}

function generateLayerPrompt(layer: LayerScore, domain: string): string {
  const failing = layer.checks.filter(c => c.status === 'fail');
  const warnings = layer.checks.filter(c => c.status === 'warning');

  let p = `You are an expert engineer resolving ${layer.name} layer issues for ${domain}.\n\n`;
  p += `### Layer: ${layer.name} (Score: ${layer.score}/${layer.maxScore} - ${layer.percentage}%)\n`;
  p += `${layer.description}\n\n`;

  if (failing.length > 0) {
    p += `#### Failures (${failing.length}):\n`;
    failing.forEach((c, i) => { p += formatCheckForPrompt(c, i + 1); });
  }
  if (warnings.length > 0) {
    p += `\n#### Warnings (${warnings.length}):\n`;
    warnings.forEach((c, i) => { p += formatCheckForPrompt(c, i + 1); });
  }
  p += `\n### Instructions:\n1. Apply static files and headers with the stack this site already uses.\n2. Provide curl commands to verify each fix.\n\n${FIX_TEMPLATE_RULES}`;
  return p;
}

function generateFixPrompt(result: ScanResult): string {
  const failing = result.layers.flatMap(l => l.checks).filter(c => c.status === 'fail');
  const warnings = result.layers.flatMap(l => l.checks).filter(c => c.status === 'warning');

  let prompt = `You are an expert full-stack engineer and AI web readiness architect.
Our website (${result.url}) scored ${result.score}/100 (Grade ${result.grade}) on the AI & Web Readiness Scanner (https://veda.ng/scan).

Fix everything below to raise the score as far as this stack allows. Some checks do not apply to every kind of site.

---
Domain: ${result.domain}
Score: ${result.score}/100
Issues: ${failing.length} failures, ${warnings.length} warnings

---
`;

  if (failing.length > 0) {
    prompt += `\n### FAILURES (${failing.length}):\n`;
    failing.forEach((c, i) => { prompt += formatCheckForPrompt(c, i + 1); });
  }

  if (warnings.length > 0) {
    prompt += `\n### WARNINGS (${warnings.length}):\n`;
    warnings.forEach((c, i) => { prompt += formatCheckForPrompt(c, i + 1); });
  }

  if (failing.length === 0 && warnings.length === 0) {
    prompt += `\nAll checks passed. Run regular CI checks at https://veda.ng/api/v1/scan.\n`;
  }

  prompt += `
---
Instructions:
1. Detect the tech stack and apply static files, route handlers, and headers the site can actually serve.
2. Skip checks that do not apply. Do not add MCP, OpenAPI, OAuth, or payments unless this site already has or intends that interface.
3. Return verification curl commands for each change you make.

${FIX_TEMPLATE_RULES}`;

  return prompt;
}

// ─── Icons ────────────────────────────────────────────────────────────────────

function IconDownload({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function IconSearch({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function IconCheck({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconCopy({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="14" x="8" y="8" rx="2" ry="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
    </svg>
  );
}

function IconChevronDown({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function IconExternalLink({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

function IconArrowRight({ className = 'w-3 h-3' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconRefresh({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" /><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 21h5v-5" />
    </svg>
  );
}



// ─── Check Row ────────────────────────────────────────────────────────────────

function CheckRow({ check, domain }: { check: CheckResult; domain: string }) {
  const [expanded, setExpanded] = useState(check.status === 'fail');
  const [copied, setCopied] = useState(false);
  const hasDetails = Boolean(check.why || check.recommendation || check.fixSnippet || check.referenceUrl);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    copyText(generateCheckPrompt(check, domain))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <div className="border-b border-border/50 py-2.5 space-y-2">
      <div
        className={cn('flex items-start justify-between gap-3', hasDetails && 'cursor-pointer select-none')}
        onClick={() => hasDetails && setExpanded(!expanded)}
        role={hasDetails ? 'button' : undefined}
        aria-expanded={hasDetails ? expanded : undefined}
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="mt-0.5 shrink-0">
            <StatusPill status={check.status} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span className="font-medium text-sm text-foreground">{check.name}</span>
              <span className="text-[10px] font-medium text-muted-foreground/60 uppercase tracking-wide">{check.layer}</span>
              {check.impact && check.impact !== 'optional' && (
                <StatusPill status={check.impact} />
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed mt-0.5 break-words">{check.details}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pt-0.5">
          <span className="text-xs text-muted-foreground tabular-nums">
            {check.status === 'na'
              ? 'N/A'
              : check.impact === 'optional'
              ? (check.score > 0 ? `+${check.score}` : '0')
              : `${check.score}/${check.maxScore}`}
          </span>
          {hasDetails && (
            <div className={cn('text-muted-foreground transition-transform duration-150', expanded && 'rotate-180')}>
              <IconChevronDown className="w-3.5 h-3.5" />
            </div>
          )}
        </div>
      </div>

      {expanded && hasDetails && (
        <div className="pt-2 space-y-2.5 text-xs">
          {check.why && (
            <p className="text-muted-foreground leading-relaxed">{check.why}</p>
          )}
          {check.recommendation && (
            <p className="text-muted-foreground leading-relaxed">{check.recommendation}</p>
          )}
          {check.fixSnippet && (
            <CodeBlock
              code={check.fixSnippet.code}
              filename={check.fixSnippet.filename}
              language={check.fixSnippet.language}
            />
          )}
          <div className="flex items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium bg-black text-white hover:bg-zinc-800 transition-colors"
            >
              {copied ? (
                <><IconCheck className="w-3 h-3" /><span>Copied</span></>
              ) : (
                <span>Fix prompt</span>
              )}
            </button>
            {check.referenceUrl && (
              <Link
                href={check.referenceUrl}
                className="inline-flex items-center gap-1 text-primary text-xs hover:underline underline-offset-2"
                onClick={e => e.stopPropagation()}
              >
                <span>Specification</span>
                <IconExternalLink className="w-2.5 h-2.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Optimization Category Dials ───────────────────────────────────────────

const CATEGORY_CHECK_IDS: Record<string, string[]> = {
  seo: [
    'title-tag', 'meta-description', 'canonical', 'html-lang', 'sitemap-xml',
    'web-doctype', 'web-viewport', 'web-heading-hierarchy', 'favicon-branding', 'og-tags', 'twitter-cards',
    'web-a11y-landmarks', 'web-color-scheme', 'seo-responsive-images', 'seo-hreflang', 'web-manifest'
  ],
  aeo: [
    'robots-ai-policy', 'robots-selective-ai-policy', 'robots-meta-ai', 'bot-ua-access',
    'seo-answer-first', 'seo-freshness', 'seo-multimodal', 'access-js-hydration', 'geo-citability'
  ],
  geo: [
    'json-ld', 'seo-schema-graph', 'seo-rich-schemas', 'seo-author-eeat',
    'rss-feed', 'security-c2pa', 'tdmrep', 'llms-txt', 'llms-full', 'geo-citability'
  ],
  agentic: [
    'mcp-server-live', 'mcp-schema-handshake', 'mcp-server-card', 'agent-skills',
    'openapi-spec', 'openapi-examples', 'auth-guide',
    'markdown-negotiation', 'markdown-twins', 'agents-txt', 'agents-json', 'agent-card',
    'ard-catalog', 'api-catalog-rfc9727', 'rate-limit-headers', 'api-dry-run',
    'agent-payments', 'commerce-protocols', 'payments-terms',
    'oauth-agent-discovery', 'oidc-discovery'
  ],
  performance: [
    'access-compression', 'access-cache-control', 'access-boilerplate-ratio', 'access-js-hydration', 'rate-limit-headers'
  ],
  security: [
    'https-tls', 'hsts', 'csp', 'xcto', 'frame-protection', 'referrer-policy',
    'permissions-policy', 'security-txt', 'security-signatures', 'security-ai-disclosure', 'web-privacy-policy'
  ],
};

const CATEGORY_DIAL_CONFIG = [
  { key: 'seo', label: 'SEO', subtitle: 'Web Standards', tip: 'HTML5 doctype, metadata, sitemaps, open graph & a11y' },
  { key: 'aeo', label: 'AEO', subtitle: 'Answer Engines', tip: 'Perplexity, SearchGPT, bot reachability & inverted pyramid' },
  { key: 'geo', label: 'GEO', subtitle: 'Generative Engine', tip: 'JSON-LD @graph entity linking, E-E-A-T credentials & digests' },
  { key: 'agentic', label: 'Agentic', subtitle: 'Autonomous APIs', tip: 'Live MCP server, OpenAPI schemas, markdown twins & dry-run' },
  { key: 'performance', label: 'Performance', subtitle: 'Speed & SSR', tip: 'Brotli compression, clean HTML payload & server rendering' },
  { key: 'security', label: 'Security', subtitle: 'Transport & Trust', tip: 'HTTPS TLS, HSTS preload, strict CSP & security.txt' },
] as const;

function getCategoryScores(result: ScanResult) {
  if (result.categoryScores) return result.categoryScores;
  const all = result.layers.flatMap(l => l.checks);
  const calc = (ids: string[]) => {
    const matched = all.filter(c => ids.includes(c.id));
    if (matched.length === 0) return 0;
    const earned = matched.reduce((a, c) => a + c.score, 0);
    const max = matched.reduce((a, c) => (c.status === 'na' || c.impact === 'optional' ? a : a + c.maxScore), 0);
    return Math.min(100, Math.round((earned / Math.max(1, max)) * 100));
  };
  return {
    seo: calc(CATEGORY_CHECK_IDS.seo),
    aeo: calc(CATEGORY_CHECK_IDS.aeo),
    geo: calc(CATEGORY_CHECK_IDS.geo),
    agentic: calc(CATEGORY_CHECK_IDS.agentic),
    performance: calc(CATEGORY_CHECK_IDS.performance),
    security: calc(CATEGORY_CHECK_IDS.security),
  };
}

function ScoreDialCard({
  score,
  label,
  subtitle,
  active,
  onClick,
}: {
  score: number;
  label: string;
  subtitle: string;
  active: boolean;
  onClick: () => void;
}) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  const isGood = clampedScore >= 90;
  const isFair = clampedScore >= 50 && clampedScore < 90;

  const strokeColor = isGood ? '#10b981' : isFair ? '#f59e0b' : '#ef4444';
  const textColor = isGood
    ? 'text-emerald-700 dark:text-emerald-400'
    : isFair
    ? 'text-amber-700 dark:text-amber-400'
    : 'text-rose-700 dark:text-rose-400';
  const circleFill = isGood
    ? 'fill-emerald-500/10'
    : isFair
    ? 'fill-amber-500/10'
    : 'fill-rose-500/10';

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex flex-col items-center text-center p-2.5 sm:p-3 rounded-lg border transition-colors select-none group focus:outline-none',
        active
          ? 'border-foreground bg-muted/40'
          : 'border-border/50 hover:border-foreground/30'
      )}
    >
      <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
        <svg className="w-14 h-14 sm:w-16 sm:h-16 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
          <circle
            cx="30"
            cy="30"
            r={radius}
            className={circleFill}
          />
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="4"
            className="text-muted/20"
          />
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="transparent"
            stroke={strokeColor}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <span className={cn('absolute text-sm sm:text-base font-bold tabular-nums tracking-tight', textColor)}>
          {clampedScore}
        </span>
      </div>

      <div className="mt-2 space-y-0.5">
        <div className="text-xs font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
          {label}
        </div>
        <div className="text-[10px] text-muted-foreground leading-tight">
          {subtitle}
        </div>
      </div>
    </button>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ScanPage() {
  const [urlInput, setUrlInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterLayer, setFilterLayer] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [copiedFixPrompt, setCopiedFixPrompt] = useState(false);
  const [copiedLayerId, setCopiedLayerId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qUrl = params.get('url') || params.get('domain') || params.get('q');
    if (qUrl && !result && !loading) {
      setUrlInput(qUrl);
      executeScan(qUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => setActiveStepIndex(p => (p + 1) % SCAN_STEPS.length), 450);
    return () => clearInterval(interval);
  }, [loading]);

  async function executeScan(target: string, bypassCache = false) {
    if (!target.trim()) return;
    setLoading(true);
    setError(null);
    setActiveStepIndex(0);
    setActiveCategory(null);
    try {
      const res = await fetch('/api/v1/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: target, refresh: bypassCache }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error?.message || data.error || 'Failed to scan target domain');
      }
      startTransition(() => {
        setResult(data);
        const u = new URL(window.location.href);
        u.searchParams.set('url', data.domain);
        window.history.replaceState({}, '', u.toString());
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }

  async function handleShareResult() {
    if (!result) return;
    const scores = getCategoryScores(result);
    const text = `${result.domain} scored ${result.score}/100 (Grade ${result.grade}) on the AI & Web Readiness Scanner\nSEO: ${scores.seo}/100 · AEO: ${scores.aeo}/100 · GEO: ${scores.geo}/100 · Agentic: ${scores.agentic}/100 · Perf: ${scores.performance}/100 · Sec: ${scores.security}/100\nhttps://veda.ng/scan?url=${encodeURIComponent(result.domain)}`;
    try {
      await copyText(text);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch { /* resilient */ }
  }

  async function handleCopyFixPrompt() {
    if (!result) return;
    try {
      await copyText(generateFixPrompt(result));
      setCopiedFixPrompt(true);
      setTimeout(() => setCopiedFixPrompt(false), 2000);
    } catch { /* resilient */ }
  }

  const handleCopyLayerPrompt = (e: React.MouseEvent, layer: LayerScore) => {
    e.stopPropagation();
    if (!result) return;
    copyText(generateLayerPrompt(layer, result.domain)).catch(() => {});
    setCopiedLayerId(layer.id);
    setTimeout(() => setCopiedLayerId(null), 2000);
  };

  function handleDownloadJson() {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.domain}-scan-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const allChecks = result?.layers.flatMap(l => l.checks) || [];
  const passingCount = allChecks.filter(c => c.status === 'pass').length;
  const warningCount = allChecks.filter(c => c.status === 'warning').length;
  const failingCount = allChecks.filter(c => c.status === 'fail').length;

  const categoryScores = result ? getCategoryScores(result) : null;

  const filteredChecks = allChecks.filter(c => {
    if (activeCategory && !CATEGORY_CHECK_IDS[activeCategory]?.includes(c.id)) return false;
    if (filterLayer !== 'all' && c.layer !== filterLayer) return false;
    if (filterStatus === 'attention') return c.status === 'fail' || c.status === 'warning';
    if (filterStatus === 'pass') return c.status === 'pass';
    return true;
  });

  return (
    <PageLayout>
      <div className="w-full space-y-8 pb-16">
        <div>
          <PageHero title="AI & Web Readiness Scanner" />
          <div className="-mt-3">
            <AuthorByline
              socials
              links={[
                { label: 'Research Paper', href: 'https://doi.org/10.5281/zenodo.24121071' },
              ]}
            />
          </div>
        </div>

        {/* ── Input form ── */}
        <section aria-label="Scan Target" className="w-full space-y-2.5">
          <form
            onSubmit={e => {
              e.preventDefault();
              if (!urlInput.trim() || loading) return;
              executeScan(urlInput);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-grow">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
                <IconSearch className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="Enter domain or URL (e.g. stripe.com)"
                value={urlInput}
                onChange={e => setUrlInput(e.target.value)}
                disabled={loading}
                className="w-full pl-10 pr-4 py-3 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-zinc-400 text-sm transition"
              />
            </div>
            <Button
              type="submit"
              disabled={loading || !urlInput.trim()}
              className="h-auto py-3 px-5 text-sm shrink-0 bg-black text-white hover:bg-zinc-800"
            >
              {loading ? 'Scanning…' : 'Scan'}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground/50">Try:</span>
            {PRESETS.map(p => (
              <button
                key={p.name}
                type="button"
                onClick={() => { setUrlInput(p.url); executeScan(p.url); }}
                disabled={loading}
                className="text-xs text-muted-foreground hover:text-foreground hover:underline font-mono px-1 py-0.5"
              >
                {p.name}
              </button>
            ))}
          </div>
        </section>

        {/* ── Loading ── */}
        {loading && (
          <section className="py-12 rounded-lg border border-border bg-card text-center space-y-4">
            <div className="text-sm font-medium text-foreground">{urlInput}</div>
            <p className="text-xs text-muted-foreground">{SCAN_STEPS[activeStepIndex]}</p>
            <div className="w-48 mx-auto bg-muted rounded-full h-1 overflow-hidden">
              <div
                className="bg-zinc-900 h-full transition-all duration-300 rounded-full"
                style={{ width: `${((activeStepIndex + 1) / SCAN_STEPS.length) * 100}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground">Probing 6 layers</p>
          </section>
        )}

        {/* ── Error ── */}
        {error && !loading && (
          <section className="px-4 py-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-sm">
            <span className="font-semibold">Scan failed: </span>{error}
          </section>
        )}

        {/* ── Results ── */}
        {result && !loading && (
          <section className="w-full space-y-6 animate-in fade-in duration-200">

            {/* Score header */}
            <div className="border-b border-border pb-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold tracking-tight text-foreground">{result.domain}</h2>
                    <span className="text-[11px] text-muted-foreground tabular-nums">{result.durationMs}ms · {new Date(result.scannedAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">{result.summary}</p>
                  <div className="flex items-center gap-3 text-xs font-medium pt-1">
                    <span className="text-emerald-600 dark:text-emerald-400">{passingCount} passed</span>
                    <span className="text-border">·</span>
                    <span className="text-amber-600 dark:text-amber-400">{warningCount} warnings</span>
                    <span className="text-border">·</span>
                    <span className="text-rose-600 dark:text-rose-400">{failingCount} failed</span>
                  </div>
                  {result.telemetry && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground pt-1 tabular-nums">
                      <span>TTFB <strong className="text-foreground font-medium">{result.telemetry.ttfbMs}ms</strong></span>
                      <span className="text-border">·</span>
                      <span>HTML <strong className="text-foreground font-medium">{result.telemetry.htmlSizeKb}KB</strong></span>
                      <span className="text-border">·</span>
                      <span>Encoding <strong className="text-foreground font-medium">{result.telemetry.compression || 'none'}</strong></span>
                      {result.telemetry.cacheControl && (
                        <>
                          <span className="text-border">·</span>
                          <span className="truncate max-w-[220px]" title={result.telemetry.cacheControl}>
                            Cache <strong className="text-foreground font-medium">{result.telemetry.cacheControl}</strong>
                          </span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-3 shrink-0">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-4xl font-bold tracking-tight">{result.score}</span>
                    <span className="text-sm text-muted-foreground">/100</span>

                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button type="button" size="sm" onClick={handleCopyFixPrompt} className="text-xs gap-1.5 h-8 px-3 bg-black text-white hover:bg-zinc-800">
                      {copiedFixPrompt
                        ? <><IconCheck className="w-3 h-3" /><span>Copied</span></>
                        : <span>Fix prompt</span>}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={handleShareResult} className="text-xs gap-1.5 h-8 px-3">
                      {copiedShare
                        ? <><IconCheck className="w-3 h-3 text-emerald-500" /><span>Copied</span></>
                        : <><IconCopy className="w-3 h-3 text-muted-foreground" /><span>Share</span></>}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={handleDownloadJson} className="text-xs gap-1.5 h-8 px-3" title="Download full JSON report">
                      <IconDownload className="w-3 h-3 text-muted-foreground" /><span>JSON</span>
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => executeScan(result.url, true)} className="text-xs gap-1.5 h-8 px-3">
                      <IconRefresh className="w-3 h-3 text-muted-foreground" /><span>Re-scan</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* AI Crawler Access Matrix */}
            {result.botPolicy && result.botPolicy.length > 0 && (
              <details className="rounded-lg border border-border bg-card px-4 py-2.5 group">
                <summary className="flex items-center justify-between cursor-pointer list-none text-xs font-medium text-foreground select-none">
                  <span>
                    AI Crawler Matrix ({result.botPolicy.filter(b => b.policy === 'allowed').length}/{result.botPolicy.length} allowed in robots.txt)
                  </span>
                  <IconChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="mt-3 pt-2.5 border-t border-border/60 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {result.botPolicy.map(entry => (
                    <div key={entry.bot} className="flex items-center justify-between gap-2 rounded border border-border/60 px-2.5 py-1.5 text-[11px]">
                      <div className="min-w-0">
                        <div className="font-mono font-medium text-foreground truncate">{entry.bot}</div>
                        <div className="text-[10px] text-muted-foreground">{entry.company} · {entry.purpose}</div>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 px-1.5 py-0.5 rounded text-[10px] font-medium capitalize',
                          entry.policy === 'allowed'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                            : entry.policy === 'blocked'
                              ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
                              : 'bg-zinc-500/10 text-muted-foreground',
                        )}
                      >
                        {entry.policy}
                      </span>
                    </div>
                  ))}
                </div>
              </details>
            )}

            {/* Category Scorecards (Circular Dials) */}
            {categoryScores && (
              <div className="py-2 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                    Scorecards
                  </h3>
                  {activeCategory && (
                    <button
                      type="button"
                      onClick={() => setActiveCategory(null)}
                      className="text-xs text-primary hover:underline self-start sm:self-auto font-medium"
                    >
                      Show all
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5">
                  {CATEGORY_DIAL_CONFIG.map(dial => {
                    const categoryScore = categoryScores[dial.key as keyof typeof categoryScores] ?? 0;
                    const isActive = activeCategory === dial.key;
                    return (
                      <ScoreDialCard
                        key={dial.key}
                        score={categoryScore}
                        label={dial.label}
                        subtitle={dial.subtitle}
                        active={isActive}
                        onClick={() => {
                          const next = isActive ? null : dial.key;
                          setActiveCategory(next);
                          setFilterLayer('all');
                          if (next) {
                            setTimeout(() => {
                              document.getElementById('findings-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 50);
                          }
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Layer cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {result.layers.map(layer => {
                const isSelected = filterLayer === layer.id && !activeCategory;
                const displayPct = Math.min(100, Math.max(0, Math.round((layer.score / Math.max(1, layer.maxScore)) * 100)));
                return (
                  <div
                    key={layer.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setActiveCategory(null);
                      setFilterLayer(isSelected ? 'all' : layer.id);
                      setFilterStatus('all');
                    }}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { setActiveCategory(null); setFilterLayer(isSelected ? 'all' : layer.id); setFilterStatus('all'); } }}
                    className={cn(
                      'p-3 rounded-lg border text-left flex flex-col gap-1.5 transition-colors group cursor-pointer',
                      isSelected
                        ? 'border-foreground bg-muted/40'
                        : 'border-border/60 hover:border-foreground/30'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-xs text-foreground">{layer.name}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={e => handleCopyLayerPrompt(e, layer)}
                          title="Copy fix prompt"
                          className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          {copiedLayerId === layer.id
                            ? <IconCheck className="w-3 h-3 text-emerald-500" />
                            : <IconCopy className="w-3 h-3" />}
                        </button>
                        <span className="text-xs font-semibold text-muted-foreground tabular-nums">{layer.score}/{layer.maxScore}</span>
                      </div>
                    </div>
                    <div className="w-full bg-muted rounded-full h-1 overflow-hidden">
                      <div className="bg-zinc-900 dark:bg-zinc-100 h-full rounded-full" style={{ width: `${displayPct}%` }} />
                    </div>
                    <span className="text-[11px] text-muted-foreground">{displayPct}% · {layer.checks.filter(c => c.status === 'pass').length}/{layer.checks.length} passed</span>
                  </div>
                );
              })}
            </div>

            {/* Capabilities grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { label: 'robots.txt AI policy',   active: result.badges.aiBotFriendly },
                { label: 'llms.txt catalog',        active: result.badges.llmsTxt },
                { label: 'ARD registry',            active: result.badges.ardCatalog },
                { label: 'RFC 9727 API catalog',    active: result.badges.apiCatalog },
                { label: 'Markdown twins',          active: result.badges.markdownTwins },
                { label: 'OpenAPI 3.1 spec',        active: result.badges.openapiSpec },
                { label: 'Live MCP server',         active: result.badges.mcpServer },
                { label: 'HTTPS & HSTS',            active: result.badges.httpsSecure },
                { label: 'Robots meta',             active: result.badges.robotsMetaAi },
                { label: 'E-E-A-T signals',         active: result.badges.authorEeat },
                { label: 'No-JS fallback',          active: result.badges.jsRenderingSelfSufficient },
                { label: 'JSON-LD entity graph',    active: result.badges.schemaEntityGraph },
                { label: 'XML/JSON sitemap',        active: result.badges.xmlOrJsonSitemap },
                { label: 'API examples',            active: result.badges.openapiExamplesReady },
                { label: 'Structured data',         active: result.badges.structuredData },
                { label: 'Micropayments',           active: result.badges.micropaymentsSupported },
              ].map(item => (
                <div
                  key={item.label}
                  className="py-1.5 px-2.5 text-xs font-medium flex items-center justify-between gap-2 min-w-0 border-b border-border/40"
                >
                  <span className="truncate min-w-0 text-muted-foreground">{item.label}</span>
                  <span className={cn('font-semibold shrink-0', item.active ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground/30')}>
                    {item.active ? '✓' : '×'}
                  </span>
                </div>
              ))}
            </div>

            {/* Findings */}
            <div id="findings-section" className="space-y-3 pt-2 scroll-mt-20">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider flex-1">Findings</h2>
                <div className="flex items-center gap-1.5 text-xs">
                  {[
                    { key: 'all',       label: `All (${allChecks.length})` },
                    { key: 'attention', label: `Issues (${warningCount + failingCount})` },
                    { key: 'pass',      label: `Passed (${passingCount})` },
                  ].map(f => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setFilterStatus(f.key)}
                      className={cn(
                        'px-2.5 py-1 rounded-md transition font-medium',
                        filterStatus === f.key ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layer filter */}
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setFilterLayer('all');
                    setActiveCategory(null);
                  }}
                  className={cn(
                    'py-1 text-xs transition border-b-2 -mb-px',
                    filterLayer === 'all' && !activeCategory
                      ? 'border-foreground text-foreground font-semibold'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  All layers
                </button>
                {(['discovery', 'access', 'usability', 'security', 'seo', 'payments'] as const).map(layer => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => {
                      setFilterLayer(layer);
                      setActiveCategory(null);
                    }}
                    className={cn(
                      'py-1 text-xs transition border-b-2 -mb-px',
                      filterLayer === layer && !activeCategory
                        ? 'border-foreground text-foreground font-semibold'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {LAYER_LABELS[layer]}
                  </button>
                ))}
              </div>

              {(filterLayer !== 'all' || filterStatus !== 'all' || activeCategory) && (
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Showing {filteredChecks.length} of {allChecks.length} checks
                    {activeCategory && ` (${activeCategory.toUpperCase()})`}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterLayer('all');
                      setFilterStatus('all');
                      setActiveCategory(null);
                    }}
                    className="text-primary hover:underline font-medium"
                  >
                    Clear filters
                  </button>
                </div>
              )}

              {filteredChecks.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg">
                  No checks match the selected filter.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {filteredChecks.map(check => (
                    <CheckRow key={check.id} check={check} domain={result.domain} />
                  ))}
                </div>
              )}
            </div>

            {/* API reference */}
            <div className="space-y-2.5 pt-2">
              <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider">
                API
              </h2>
              <CodeBlock
                filename="curl"
                code={`curl -X POST https://veda.ng/api/v1/scan \\\n  -H "Content-Type: application/json" \\\n  -d '{"url":"${result.domain}"}'`}
              />
              <div className="flex flex-wrap gap-4 text-xs font-medium pt-1">
                <Link href="/openapi.json" target="_blank" className="text-primary hover:underline inline-flex items-center gap-1">
                  <span>OpenAPI spec</span><IconArrowRight className="w-2.5 h-2.5" />
                </Link>
                <Link href="/.well-known/mcp" className="text-primary hover:underline inline-flex items-center gap-1">
                  <span>MCP endpoint</span><IconArrowRight className="w-2.5 h-2.5" />
                </Link>
              </div>
            </div>
          </section>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">
              Need help growing agent traffic, AEO &amp; SEO?
            </p>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-black px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 transition-colors shrink-0"
          >
            <span>Connect with Vedang</span>
            <IconArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div id="leaderboard-heading">
          <LeaderboardSection />
        </div>
      </div>
    </PageLayout>
  );
}
