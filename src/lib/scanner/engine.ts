import { BotPolicyEntry, CheckResult, ScanResult } from './types';

const PROBE_TIMEOUT_MS = 4500;

const AI_BOT_LIST: Array<{ bot: string; company: string; purpose: BotPolicyEntry['purpose'] }> = [
  { bot: 'GPTBot', company: 'OpenAI', purpose: 'search' },
  { bot: 'OAI-SearchBot', company: 'OpenAI', purpose: 'search' },
  { bot: 'ChatGPT-User', company: 'OpenAI', purpose: 'assistant' },
  { bot: 'ClaudeBot', company: 'Anthropic', purpose: 'search' },
  { bot: 'Claude-User', company: 'Anthropic', purpose: 'assistant' },
  { bot: 'PerplexityBot', company: 'Perplexity', purpose: 'search' },
  { bot: 'Perplexity-User', company: 'Perplexity', purpose: 'assistant' },
  { bot: 'Google-Extended', company: 'Google', purpose: 'search' },
  { bot: 'Applebot-Extended', company: 'Apple', purpose: 'search' },
  { bot: 'DeepSeekBot', company: 'DeepSeek', purpose: 'search' },
  { bot: 'Meta-ExternalAgent', company: 'Meta', purpose: 'assistant' },
  { bot: 'Amazonbot', company: 'Amazon', purpose: 'search' },
  { bot: 'CCBot', company: 'Common Crawl', purpose: 'training' },
  { bot: 'ByteSpider', company: 'ByteDance', purpose: 'training' },
];

function evaluateBotPolicies(robotsTxt: string): BotPolicyEntry[] {
  const lines = robotsTxt.split(/\r?\n/);
  const blocks: Array<{ agents: string[]; allowsRoot: boolean; disallowsRoot: boolean }> = [];
  let current: { agents: string[]; allowsRoot: boolean; disallowsRoot: boolean } | null = null;
  let seenRuleInBlock = false;

  for (const rawLine of lines) {
    const line = rawLine.replace(/#.*$/, '').trim();
    if (!line) {
      current = null;
      seenRuleInBlock = false;
      continue;
    }
    const uaMatch = line.match(/^user-agent:\s*(.+)$/i);
    if (uaMatch) {
      const agent = uaMatch[1].trim().toLowerCase();
      if (!current || seenRuleInBlock) {
        current = { agents: [agent], allowsRoot: false, disallowsRoot: false };
        blocks.push(current);
        seenRuleInBlock = false;
      } else {
        current.agents.push(agent);
      }
      continue;
    }
    if (!current) continue;
    if (/^allow:\s*\/\s*$/i.test(line)) {
      current.allowsRoot = true;
      seenRuleInBlock = true;
    } else if (/^disallow:\s*\/\s*$/i.test(line)) {
      current.disallowsRoot = true;
      seenRuleInBlock = true;
    } else if (/^(allow|disallow):/i.test(line)) {
      seenRuleInBlock = true;
    }
  }

  const wildcardBlock = blocks.find((b) => b.agents.includes('*'));
  return AI_BOT_LIST.map(({ bot, company, purpose }) => {
    const specific = blocks.find((b) => b.agents.includes(bot.toLowerCase()));
    let policy: BotPolicyEntry['policy'] = 'unspecified';
    if (specific) {
      if (specific.disallowsRoot && !specific.allowsRoot) policy = 'blocked';
      else if (specific.allowsRoot || !specific.disallowsRoot) policy = 'allowed';
    } else if (wildcardBlock) {
      if (wildcardBlock.disallowsRoot && !wildcardBlock.allowsRoot) policy = 'blocked';
      else if (wildcardBlock.allowsRoot || !wildcardBlock.disallowsRoot) policy = 'allowed';
    }
    return { bot, company, purpose, policy };
  });
}

function isPrivateIpOrHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim();
  if (
    host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '::1' ||
    host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.localhost')
  ) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}

export function normalizeTargetUrl(input: string): { url: string; domain: string; origin: string } {
  let raw = input.trim();
  if (!raw.startsWith('http://') && !raw.startsWith('https://')) raw = `https://${raw}`;
  const parsed = new URL(raw);
  if (isPrivateIpOrHost(parsed.hostname)) {
    throw new Error(`Scanning private or local address '${parsed.hostname}' is not permitted.`);
  }
  return { url: parsed.toString(), domain: parsed.hostname, origin: parsed.origin };
}

type FetchResult = { ok: boolean; status: number; text: string; headers: Headers; elapsedMs: number } | null;

async function safeFetch(url: string, init?: RequestInit): Promise<FetchResult> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent': 'VedaAgenticScanner/1.0 (+https://veda.ng/scan; agent-readiness-audit)',
        ...init?.headers,
      },
    });
    const elapsedMs = Date.now() - t0;
    const text = await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, text, headers: res.headers, elapsedMs };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

function scoreLayer(checks: CheckResult[]) {
  const score = checks.reduce((a, c) => a + c.score, 0);
  // Total displayed max score for applicable checks
  const layerMaxScore = checks.reduce((a, c) => (c.status === 'na' ? a : a + c.maxScore), 0);
  // Baseline denominator for 100% mastery (excludes optional bonus checks from dragging down percentage)
  const baselineMax = checks.reduce((a, c) => {
    if (c.status === 'na' || c.impact === 'optional') return a;
    return a + c.maxScore;
  }, 0);
  const effectiveMax = Math.max(1, baselineMax);
  const percentage = Math.min(100, Math.round((score / effectiveMax) * 100));
  return { score, maxScore: Math.max(score, layerMaxScore), percentage };
}

export async function scanDomain(targetInput: string): Promise<ScanResult> {
  const startTime = Date.now();
  const { url, domain, origin } = normalizeTargetUrl(targetInput);

  // ── Parallel probe fetches ─────────────────────────────────────────────────
  const [
    robotsRes, llmsRes, llmsFullRes, llmsSmallRes,
    ardRes, aiCatalogRes, apiCatalogRes, pluginRes, sitemapRes,
    mdAcceptRes, mdTwinRes, botUaRes, perplexityUaRes,
    mcpWellKnownRes, mcpApiRes, openapiRes, openapiWellKnownRes, authRes,
    oauthAuthServerRes, oauthProtectedRes, httpSignaturesRes,
    agentsTxtRes, agentsJsonRes, agentCardRes,
    securityTxtRes, tdmrepRes, feedRes, feedJsonRes,
    homepageRes, apiRootRes,
    aiPluginRes, sitemapJsonRes, termsRes, faviconRes,
    mcpServerCardRes, agentSkillsRes, skillMdRes, oidcRes, ucpRes,
  ] = await Promise.all([
    safeFetch(`${origin}/robots.txt`),
    safeFetch(`${origin}/llms.txt`),
    safeFetch(`${origin}/llms-full.txt`),
    safeFetch(`${origin}/llms-small.txt`),
    safeFetch(`${origin}/.well-known/ard.json`),
    safeFetch(`${origin}/.well-known/ai-catalog.json`),
    safeFetch(`${origin}/.well-known/api-catalog`),
    safeFetch(`${origin}/plugin.json`),
    safeFetch(`${origin}/sitemap.xml`),
    safeFetch(`${origin}/`, { headers: { Accept: 'text/markdown, text/plain;q=0.9' } }),
    safeFetch(`${origin}/index.md`),
    safeFetch(`${origin}/`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)' } }),
    safeFetch(`${origin}/`, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)' } }),
    safeFetch(`${origin}/.well-known/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 'probe-1', method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'veda-scanner', version: '1.0' } } }),
    }),
    safeFetch(`${origin}/api/mcp`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 'probe-2', method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'veda-scanner', version: '1.0' } } }),
    }),
    safeFetch(`${origin}/openapi.json`),
    safeFetch(`${origin}/.well-known/openapi.json`),
    safeFetch(`${origin}/auth.md`),
    safeFetch(`${origin}/.well-known/oauth-authorization-server`),
    safeFetch(`${origin}/.well-known/oauth-protected-resource`),
    safeFetch(`${origin}/.well-known/http-message-signatures-directory`),
    safeFetch(`${origin}/agents.txt`),
    safeFetch(`${origin}/.well-known/agents.json`),
    safeFetch(`${origin}/.well-known/agent-card.json`),
    safeFetch(`${origin}/.well-known/security.txt`),
    safeFetch(`${origin}/.well-known/tdmrep.json`),
    safeFetch(`${origin}/feed.xml`),
    safeFetch(`${origin}/feed.json`),
    safeFetch(`${origin}/`),
    safeFetch(`${origin}/api`),
    safeFetch(`${origin}/.well-known/ai-plugin.json`),
    safeFetch(`${origin}/.well-known/sitemap.json`),
    safeFetch(`${origin}/terms-of-use.md`),
    safeFetch(`${origin}/favicon.ico`),
    safeFetch(`${origin}/.well-known/mcp/server-card.json`),
    safeFetch(`${origin}/.well-known/agent-skills/index.json`),
    safeFetch(`${origin}/SKILL.md`),
    safeFetch(`${origin}/.well-known/openid-configuration`),
    safeFetch(`${origin}/.well-known/ucp`),
  ]);

  const homepageHtml = homepageRes?.text || mdAcceptRes?.text || '';
  const secHeaders = homepageRes?.headers ?? mdAcceptRes?.headers ?? botUaRes?.headers;

  // Extract custom sitemap from robots.txt if declared
  let customSitemapUrl: string | null = null;
  if (robotsRes?.ok && robotsRes.text) {
    const smMatch = robotsRes.text.match(/Sitemap:\s*(https?:\/\/[^\s\r\n]+)/i);
    if (smMatch) {
      customSitemapUrl = smMatch[1].trim();
    }
  }

  // Extract custom RSS/Atom feed from HTML <head> if declared
  let customFeedUrl: string | null = null;
  if (homepageHtml) {
    const feedMatch = homepageHtml.match(/<link[^>]+(?:rel=["']alternate["'][^>]+type=["']application\/(?:rss\+xml|atom\+xml|feed\+json)["']|type=["']application\/(?:rss\+xml|atom\+xml|feed\+json)["'][^>]+rel=["']alternate["'])[^>]+href=["']([^"']+)["']/i);
    if (feedMatch) {
      const rawHref = feedMatch[1].trim();
      customFeedUrl = rawHref.startsWith('http') ? rawHref : `${origin}${rawHref.startsWith('/') ? '' : '/'}${rawHref}`;
    }
  }

  // Second-stage targeted fallbacks
  const [
    customSitemapRes, sitemapIndexRes,
    securityTxtLegacyRes, llmsWellKnownRes,
    openapiYamlRes, customFeedRes,
  ] = await Promise.all([
    customSitemapUrl ? safeFetch(customSitemapUrl) : Promise.resolve(null),
    (!sitemapRes?.ok || !sitemapRes.text) ? safeFetch(`${origin}/sitemap_index.xml`) : Promise.resolve(null),
    (!securityTxtRes?.ok || !securityTxtRes.text) ? safeFetch(`${origin}/security.txt`) : Promise.resolve(null),
    (!llmsRes?.ok || !llmsRes.text) ? safeFetch(`${origin}/.well-known/llms.txt`) : Promise.resolve(null),
    (!openapiRes?.ok && !openapiWellKnownRes?.ok) ? safeFetch(`${origin}/openapi.yaml`) : Promise.resolve(null),
    customFeedUrl ? safeFetch(customFeedUrl) : Promise.resolve(null),
  ]);

  const activeSitemapRes = (sitemapRes?.ok && (sitemapRes.text.includes('<urlset') || sitemapRes.text.includes('<sitemapindex')))
    ? sitemapRes
    : (customSitemapRes?.ok && (customSitemapRes.text.includes('<urlset') || customSitemapRes.text.includes('<sitemapindex')))
    ? customSitemapRes
    : (sitemapIndexRes?.ok && (sitemapIndexRes.text.includes('<urlset') || sitemapIndexRes.text.includes('<sitemapindex')))
    ? sitemapIndexRes
    : null;

  const activeSecurityTxtRes = (securityTxtRes?.ok && securityTxtRes.text.includes('Contact:'))
    ? securityTxtRes
    : (securityTxtLegacyRes?.ok && securityTxtLegacyRes.text.includes('Contact:'))
    ? securityTxtLegacyRes
    : null;

  const activeLlmsRes = (llmsRes?.ok && llmsRes.text.length > 50)
    ? llmsRes
    : (llmsWellKnownRes?.ok && llmsWellKnownRes.text.length > 50)
    ? llmsWellKnownRes
    : null;

  const activeFeedRes = (feedRes?.ok && (feedRes.text.includes('<rss') || feedRes.text.includes('<feed')))
    ? feedRes
    : (feedJsonRes?.ok)
    ? feedJsonRes
    : (customFeedRes?.ok && (customFeedRes.text.includes('<rss') || customFeedRes.text.includes('<feed') || customFeedRes.text.includes('version')))
    ? customFeedRes
    : null;

  const isHttps = origin.startsWith('https://');
  const hsts = secHeaders?.get('strict-transport-security') || '';
  const csp = secHeaders?.get('content-security-policy') || '';
  const xcto = secHeaders?.get('x-content-type-options') || '';
  const xfo = secHeaders?.get('x-frame-options') || '';
  const rp = secHeaders?.get('referrer-policy') || '';
  const pp = secHeaders?.get('permissions-policy') || '';
  const xRobotsTag = secHeaders?.get('x-robots-tag') || '';

  function getMetaContent(name: string, html: string): string {
    const m = html.match(new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]+content=["']([^"']+)["']`, 'i'))
           || html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["']`, 'i'));
    return m ? m[1] : '';
  }

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 1: Discovery (13 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const discoveryChecks: CheckResult[] = [];

  // 1.1 AI Crawler Policy (14-bot matrix)
  const botPolicy: BotPolicyEntry[] = (robotsRes?.ok && robotsRes.text)
    ? evaluateBotPolicies(robotsRes.text)
    : AI_BOT_LIST.map((b) => ({ ...b, policy: 'unspecified' as const }));
  const allowedSearchBots = botPolicy.filter((b) => b.purpose !== 'training' && b.policy === 'allowed').length;
  const blockedSearchBots = botPolicy.filter((b) => b.purpose !== 'training' && b.policy === 'blocked').length;

  if (robotsRes?.ok && robotsRes.text) {
    const txt = robotsRes.text;
    const allowsGptBot    = !/User-agent:\s*GPTBot[\s\S]*?Disallow:\s*\/\s*$/im.test(txt);
    const allowsClaudeBot = !/User-agent:\s*ClaudeBot[\s\S]*?Disallow:\s*\/\s*$/im.test(txt);
    const allowsPerplexity = !/User-agent:\s*PerplexityBot[\s\S]*?Disallow:\s*\/\s*$/im.test(txt);
    const mentionsAiBots  = /GPTBot|ClaudeBot|PerplexityBot|OAI-SearchBot|ChatGPT-User|Claude-User|Perplexity-User|Google-Extended|Applebot-Extended|Meta-ExternalAgent/i.test(txt);

    if (allowsGptBot && allowsClaudeBot && allowsPerplexity && mentionsAiBots) {
      discoveryChecks.push({
        id: 'robots-ai-policy', name: 'AI Crawler Policy (robots.txt)', layer: 'discovery',
        status: 'pass', score: 3, maxScore: 3, impact: 'critical',
        details: `robots.txt explicitly allows GPTBot, ClaudeBot, and PerplexityBot (${allowedSearchBots}/12 search & assistant bots allowed, ${blockedSearchBots} blocked).`,
        why: 'ChatGPT, Perplexity, and Claude\'s web search bots consult robots.txt before crawling. If your site isn\'t explicitly allowed, you won\'t appear in AI-generated answers, even if your content is publicly accessible via a browser.',
        referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
      });
    } else if (allowsGptBot || allowsClaudeBot) {
      discoveryChecks.push({
        id: 'robots-ai-policy', name: 'AI Crawler Policy (robots.txt)', layer: 'discovery',
        status: 'pass', score: 2, maxScore: 3, impact: 'critical',
        details: 'robots.txt allows some primary AI search bots but lacks explicit directives for all major answer engines.',
        why: 'Partial AI bot coverage means some answer engines (e.g. Perplexity, DeepSeek) may not crawl your content, reducing your citation surface in AI search results.',
        recommendation: 'Add explicit per-agent directives for all major AI answer engines and distinguish them from scraper bots.',
        fixSnippet: { language: 'robots.txt', filename: 'public/robots.txt', code: `# Allow AI Answer Engines\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nUser-agent: OAI-SearchBot\nUser-agent: Google-Extended\nUser-agent: DeepSeekBot\nUser-agent: Applebot-Extended\nAllow: /\n\n# Block Mass Dataset Harvesters\nUser-agent: CCBot\nUser-agent: ByteSpider\nDisallow: /` },
        referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
      });
    } else {
      discoveryChecks.push({
        id: 'robots-ai-policy', name: 'AI Crawler Policy (robots.txt)', layer: 'discovery',
        status: 'warning', score: 1, maxScore: 3, impact: 'critical',
        details: 'robots.txt does not include explicit directives for AI answer engine bots, or actively blocks them.',
        why: 'Without explicit AI bot rules, answer engines like ChatGPT and Perplexity may not index your content. A catch-all `Allow: *` is insufficient: dedicated per-agent rules signal intent and prevent over-broad blocks from applying.',
        recommendation: 'Add explicit Allow rules for AI answer engines. You can separately block training crawlers (CCBot, ByteSpider) while keeping search bots open.',
        fixSnippet: { language: 'robots.txt', filename: 'public/robots.txt', code: `# Allow AI Answer Engines & Search Bots\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nUser-agent: OAI-SearchBot\nUser-agent: Google-Extended\nUser-agent: DeepSeekBot\nAllow: /\n\n# Block Scraping / Mass Dataset Harvesters\nUser-agent: CCBot\nUser-agent: ByteSpider\nDisallow: /` },
        referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
      });
    }
  } else {
    discoveryChecks.push({
      id: 'robots-ai-policy', name: 'AI Crawler Policy (robots.txt)', layer: 'discovery',
      status: 'fail', score: 0, maxScore: 3, impact: 'critical',
      details: 'No robots.txt file found at /robots.txt (returned 404 or connection error).',
      why: 'robots.txt is the first thing AI crawlers check before visiting any page. Without it, bots must assume default behaviour: some may avoid your site entirely, costing you citations in AI search products.',
      recommendation: 'Publish a robots.txt file at the root of your domain with explicit AI bot directives and a Sitemap reference.',
      fixSnippet: { language: 'robots.txt', filename: 'public/robots.txt', code: `User-agent: *\nAllow: /\n\n# Allow AI Answer Engines explicitly\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: PerplexityBot\nAllow: /\n\nSitemap: ${origin}/sitemap.xml` },
      referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
    });
  }

  // 1.2 llms.txt
  if (activeLlmsRes?.ok && activeLlmsRes.text && activeLlmsRes.text.length > 50) {
    const hasStructure = /^#\s+/m.test(activeLlmsRes.text) && /\[.*?\]\(.*?\)/.test(activeLlmsRes.text);
    discoveryChecks.push({
      id: 'llms-txt', name: 'LLM Index (llms.txt)', layer: 'discovery',
      status: hasStructure ? 'pass' : 'warning',
      score: hasStructure ? 3 : 2, maxScore: 3, impact: 'critical',
      details: hasStructure
        ? `Valid llms.txt found (${(activeLlmsRes.text.length / 1024).toFixed(1)} KB) with structured markdown links.`
        : 'llms.txt exists but lacks standard markdown structure (# title and [link](url) syntax).',
      why: 'llms.txt is the emerging standard (llmstxt.org) for feeding clean, condensed context to LLMs, IDE agents (Cursor, Windsurf), and autonomous models without HTML boilerplate.',
      referenceUrl: 'https://llmstxt.org',
    });
  } else {
    discoveryChecks.push({
      id: 'llms-txt', name: 'LLM Index (llms.txt)', layer: 'discovery',
      status: 'fail', score: 0, maxScore: 3, impact: 'critical',
      details: 'No /llms.txt found at domain root (returned 404).',
      why: 'When AI agents research your site, an llms.txt file gives them a structured index of your core pages, improving the accuracy of agent-generated responses.',
      recommendation: 'Create a plain-markdown /llms.txt index with links to your documentation and key resources.',
      fixSnippet: { language: 'markdown', filename: 'public/llms.txt', code: `# ${domain}\n\n> One sentence from the real homepage. Do not invent a product.\n\n## Pages\n- [Home](${origin}): Describe the page that already exists.\n# Add further bullets only for URLs this site already serves.` },
      referenceUrl: 'https://llmstxt.org',
    });
  }

  // 1.3 llms-full.txt or llms-small.txt
  if (llmsFullRes?.ok && llmsFullRes.text && llmsFullRes.text.length > 100) {
    discoveryChecks.push({
      id: 'llms-full', name: 'Full LLM Digest (llms-full.txt)', layer: 'discovery',
      status: 'pass', score: 2, maxScore: 2, impact: 'recommended',
      details: `Full-text llms-full.txt detected (${(llmsFullRes.text.length / 1024).toFixed(1)} KB) for comprehensive context windows.`,
      why: 'llms-full.txt concatenates all essential documentation into a single file, allowing AI agents to ingest your entire site in one single prompt without crawling hundreds of individual URLs.',
      referenceUrl: 'https://llmstxt.org',
    });
  } else if (llmsSmallRes?.ok && llmsSmallRes.text) {
    discoveryChecks.push({
      id: 'llms-full', name: 'Full LLM Digest (llms-full.txt / llms-small.txt)', layer: 'discovery',
      status: 'pass', score: 2, maxScore: 2, impact: 'recommended',
      details: `Token-optimized llms-small.txt detected (${(llmsSmallRes.text.length / 1024).toFixed(1)} KB).`,
      why: 'Provides lightweight documentation for context-constrained LLM agents.',
      referenceUrl: 'https://llmstxt.org',
    });
  } else {
    discoveryChecks.push({
      id: 'llms-full', name: 'Full LLM Digest (llms-full.txt)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No llms-full.txt found at /llms-full.txt.',
      why: 'Large context models (Gemini 1.5, Claude 3.5, GPT-4o) prefer reading one comprehensive file instead of orchestrating multi-hop web requests.',
      recommendation: 'Generate an llms-full.txt aggregating your main Markdown documentation into a single file.',
      fixSnippet: { language: 'bash', filename: 'scripts/generate-llms-full.sh', code: `# Concatenate markdown this site already publishes. Do not create a docs folder just for this file.\n# cat path/to/existing-page.md >> public/llms-full.txt` },
      referenceUrl: 'https://llmstxt.org',
    });
  }

  // 1.4 ARD Catalog (Agent Readiness Directory)
  if (ardRes?.ok && ardRes.text) {
    let isValidJson = false;
    try { JSON.parse(ardRes.text); isValidJson = true; } catch { /* ignore */ }
    discoveryChecks.push({
      id: 'ard-catalog', name: 'Agent Readiness Directory (ard.json)', layer: 'discovery',
      status: isValidJson ? 'pass' : 'warning',
      score: isValidJson ? 2 : 1, maxScore: 2, impact: 'recommended',
      details: isValidJson ? 'Valid ARD catalog found at /.well-known/ard.json.' : 'ard.json exists but contains invalid JSON.',
      why: 'The ARD specification provides a machine-readable directory of agent interfaces, MCP endpoints, and OpenAPI schemas at a standardized .well-known location.',
      referenceUrl: 'https://doi.org/10.5281/zenodo.24121071',
    });
  } else {
    discoveryChecks.push({
      id: 'ard-catalog', name: 'Agent Readiness Directory (ard.json)', layer: 'discovery',
      status: 'fail', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No ARD catalog found at /.well-known/ard.json.',
      why: 'Autonomous agents check /.well-known/ard.json to discover MCP endpoints, OpenAPI specs, and authentication requirements in one standardized call.',
      recommendation: 'Publish an ard.json catalog at /.well-known/ard.json describing your machine interfaces.',
      fixSnippet: { language: 'json', filename: 'public/.well-known/ard.json', code: `{\n  "version": "0.91",\n  "name": "${domain}",\n  "description": "REPLACE: one sentence about real machine interfaces on ${domain}",\n  "llmstxt": "${origin}/llms.txt"\n}` },
      referenceUrl: 'https://doi.org/10.5281/zenodo.24121071',
    });
  }

  // 1.5 AI Service Catalog
  if (aiCatalogRes?.ok) {
    discoveryChecks.push({
      id: 'ai-catalog', name: 'AI Service Catalog (ai-catalog.json)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'AI catalog found at /.well-known/ai-catalog.json.',
      why: 'Discloses available AI services, models, and integrations to discovery engines.',
    });
  } else {
    discoveryChecks.push({
      id: 'ai-catalog', name: 'AI Service Catalog (ai-catalog.json)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No AI catalog found at /.well-known/ai-catalog.json.',
      why: 'An AI catalog helps aggregators index the machine interfaces and models your platform supports.',
      recommendation: 'Add /.well-known/ai-catalog.json if your site exposes AI tools or APIs.',
    });
  }

  // 1.6 RFC 9727 API Catalog
  if (apiCatalogRes?.ok && apiCatalogRes.text) {
    discoveryChecks.push({
      id: 'api-catalog-rfc9727', name: 'IETF API Catalog (RFC 9727)', layer: 'discovery',
      status: 'pass', score: 2, maxScore: 2, impact: 'recommended',
      details: 'RFC 9727 API Catalog found at /.well-known/api-catalog.',
      why: 'IETF RFC 9727 standardizes how APIs, OpenAPI definitions, and documentation are discovered by automated machines and agents.',
      referenceUrl: 'https://datatracker.ietf.org/doc/rfc9727/',
    });
  } else {
    discoveryChecks.push({
      id: 'api-catalog-rfc9727', name: 'IETF API Catalog (RFC 9727)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No RFC 9727 API Catalog found at /.well-known/api-catalog.',
      why: 'The RFC 9727 standard enables standard machine discovery of APIs, eliminating guesswork for autonomous AI agents.',
      recommendation: 'Add /.well-known/api-catalog pointing to your OpenAPI specification.',
      fixSnippet: { language: 'json', filename: 'public/.well-known/api-catalog', code: `{\n  "link-template": [\n    {\n      "href": "${origin}/openapi.json",\n      "rel": "service-desc",\n      "type": "application/json"\n    }\n  ]\n}` },
      referenceUrl: 'https://datatracker.ietf.org/doc/rfc9727/',
    });
  }

  // 1.7 XML Sitemap
  if (activeSitemapRes?.ok && activeSitemapRes.text && (activeSitemapRes.text.includes('<urlset') || activeSitemapRes.text.includes('<sitemapindex') || activeSitemapRes.text.includes('<sitemap'))) {
    const isLinkedFromRobots = Boolean(robotsRes?.text && /Sitemap:\s*https?:\/\//i.test(robotsRes.text));
    discoveryChecks.push({
      id: 'sitemap-xml', name: 'XML Sitemap (sitemap.xml)', layer: 'discovery',
      status: isLinkedFromRobots ? 'pass' : 'warning',
      score: isLinkedFromRobots ? 2 : 1, maxScore: 2, impact: 'critical',
      details: isLinkedFromRobots
        ? 'Valid XML sitemap found and referenced in robots.txt.'
        : 'Valid XML sitemap found, but not referenced in robots.txt.',
      why: 'Search bots and AI indexers use sitemaps to discover all canonical URLs on your domain without needing to brute-force crawl every internal link.',
      recommendation: isLinkedFromRobots ? undefined : 'Add a Sitemap directive to your robots.txt file so crawlers can discover it automatically.',
      fixSnippet: isLinkedFromRobots ? undefined : { language: 'robots.txt', filename: 'public/robots.txt', code: `Sitemap: ${origin}/sitemap.xml` },
      referenceUrl: 'https://sitemaps.org',
    });
  } else {
    discoveryChecks.push({
      id: 'sitemap-xml', name: 'XML Sitemap (sitemap.xml)', layer: 'discovery',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: 'No valid XML sitemap found at /sitemap.xml, /sitemap_index.xml, or declared in robots.txt.',
      why: 'Without a sitemap, new pages may take weeks to be discovered by AI search bots (Perplexity, SearchGPT, Google).',
      recommendation: 'Generate and serve a standard sitemap.xml and reference it in your robots.txt.',
      fixSnippet: { language: 'xml', filename: 'public/sitemap.xml', code: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${origin}</loc>\n    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>\n    <changefreq>daily</changefreq>\n    <priority>1.0</priority>\n  </url>\n</urlset>` },
      referenceUrl: 'https://sitemaps.org',
    });
  }

  // 1.8 agents.txt
  if (agentsTxtRes?.ok && agentsTxtRes.text && agentsTxtRes.text.length > 20) {
    discoveryChecks.push({
      id: 'agents-txt', name: 'Agent Permissions (agents.txt)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'recommended',
      details: 'agents.txt found at domain root specifying machine interaction boundaries.',
      why: 'agents.txt lets you declare what autonomous agents are permitted to do on your site (e.g. read-only, transactions permitted, tool usage boundaries).',
    });
  } else {
    discoveryChecks.push({
      id: 'agents-txt', name: 'Agent Permissions (agents.txt)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'recommended',
      details: 'No /agents.txt file found.',
      why: 'Declares operational permissions and boundaries specifically for autonomous agents.',
      recommendation: 'Create an /agents.txt file defining agent permissions.',
      fixSnippet: { language: 'text', filename: 'public/agents.txt', code: `User-agent: *\nAllow-action: read\nDisallow-action: write\n# Contact: mailto:REPLACE_WITH_A_REAL_ADDRESS` },
    });
  }

  // 1.9 agents.json
  if (agentsJsonRes?.ok) {
    discoveryChecks.push({
      id: 'agents-json', name: 'Agent Manifest (.well-known/agents.json)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'agents.json found at /.well-known/agents.json.',
      why: 'Provides a structured machine-readable manifest of available agents and tools.',
    });
  } else {
    discoveryChecks.push({
      id: 'agents-json', name: 'Agent Manifest (.well-known/agents.json)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No /.well-known/agents.json found.',
      why: 'Structured agent manifests allow automated agent registries to index your capabilities.',
      recommendation: 'Add /.well-known/agents.json if your site exposes autonomous agents.',
    });
  }

  // 1.10 agent-card.json (A2A Protocol)
  if (agentCardRes?.ok) {
    discoveryChecks.push({
      id: 'agent-card', name: 'A2A Agent Card (.well-known/agent-card.json)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'A2A Agent Card found at /.well-known/agent-card.json.',
      why: 'The Agent-to-Agent (A2A) protocol uses agent cards for agent identity and capability negotiation.',
      referenceUrl: 'https://a2a-protocol.org/latest/specification/',
    });
  } else {
    discoveryChecks.push({
      id: 'agent-card', name: 'A2A Agent Card (.well-known/agent-card.json)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No /.well-known/agent-card.json found.',
      why: 'Enables autonomous agent-to-agent capability discovery.',
      recommendation: 'Add /.well-known/agent-card.json if your platform supports A2A interactions.',
      referenceUrl: 'https://a2a-protocol.org/latest/specification/',
    });
  }

  // 1.11 Selective AI Crawler Rules
  if (robotsRes?.ok && robotsRes.text) {
    const txt = robotsRes.text;
    const hasSearchBots = /GPTBot|ClaudeBot|PerplexityBot|OAI-SearchBot/i.test(txt);
    const hasScraperDistinction = /CCBot|ByteSpider|cohere-ai|Diffbot/i.test(txt);
    if (hasSearchBots && hasScraperDistinction) {
      discoveryChecks.push({
        id: 'robots-selective-ai-policy', name: 'Selective AI Crawler Policy', layer: 'discovery',
        status: 'pass', score: 2, maxScore: 2, impact: 'important',
        details: 'robots.txt clearly distinguishes search bots from mass dataset training scrapers.',
        why: 'Allows your content to be cited in real-time AI search answers (ChatGPT, Perplexity) while protecting against unpaid bulk training scrapers.',
        referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
      });
    } else {
      discoveryChecks.push({
        id: 'robots-selective-ai-policy', name: 'Selective AI Crawler Policy', layer: 'discovery',
        status: 'warning', score: 1, maxScore: 2, impact: 'important',
        details: 'robots.txt does not distinguish between search answer bots and training dataset scrapers.',
        why: 'Without granular rules, blanket blocks unintentionally remove you from AI citations.',
        recommendation: 'Allow OAI-SearchBot and PerplexityBot while disallowing CCBot and ByteSpider.',
        fixSnippet: { language: 'robots.txt', filename: 'public/robots.txt', code: `# Allow real-time search & citation bots\nUser-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nAllow: /\n\n# Disallow mass training scrapers\nUser-agent: CCBot\nUser-agent: ByteSpider\nDisallow: /` },
        referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
      });
    }
  } else {
    discoveryChecks.push({
      id: 'robots-selective-ai-policy', name: 'Selective AI Crawler Policy', layer: 'discovery',
      status: 'fail', score: 0, maxScore: 2, impact: 'important',
      details: 'No robots.txt available to evaluate selective crawler policies.',
      why: 'Granular crawler rules ensure maximum visibility in AI search.',
      recommendation: 'Publish robots.txt, allow search citation bots, and disallow bulk training crawlers.',
      fixSnippet: { language: 'robots.txt', filename: 'public/robots.txt', code: `# Allow real-time search and citation bots\nUser-agent: OAI-SearchBot\nUser-agent: PerplexityBot\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nAllow: /\n\n# Disallow mass training scrapers\nUser-agent: CCBot\nUser-agent: ByteSpider\nDisallow: /` },
      referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9309',
    });
  }

  // 1.12 OpenAI / Anthropic Plugin Manifest
  if (aiPluginRes?.ok || pluginRes?.ok) {
    discoveryChecks.push({
      id: 'openai-plugin', name: 'OpenAI Plugin Manifest (ai-plugin.json)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'AI plugin manifest detected at standard location.',
      why: 'Standardizes tool schemas for ChatGPT and assistant extensions.',
    });
  } else {
    discoveryChecks.push({
      id: 'openai-plugin', name: 'OpenAI Plugin Manifest (ai-plugin.json)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No plugin manifest found at /.well-known/ai-plugin.json.',
      why: 'Enables ChatGPT and other assistant platforms to discover APIs as interactive plugins.',
      recommendation: 'Provide an ai-plugin.json manifest if exposing assistant tools.',
    });
  }

  // 1.13 Machine JSON Sitemap
  if (sitemapJsonRes?.ok && sitemapJsonRes.text && sitemapJsonRes.text.includes('{')) {
    discoveryChecks.push({
      id: 'sitemap-json', name: 'JSON Sitemap (.well-known/sitemap.json)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'Machine-optimized JSON sitemap detected.',
      why: 'JSON sitemaps are faster for LLMs to parse than XML representations.',
    });
  } else {
    discoveryChecks.push({
      id: 'sitemap-json', name: 'JSON Sitemap (.well-known/sitemap.json)', layer: 'discovery',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No machine-readable JSON sitemap found at /.well-known/sitemap.json.',
      why: 'JSON sitemaps reduce parsing tokens for autonomous agents.',
      recommendation: 'Generate a lightweight JSON sitemap alongside your XML sitemap.',
    });
  }

  // 1.14 MCP Server Card (SEP-2127 static discovery)
  const hasMcpServerCard = Boolean(
    mcpServerCardRes?.ok &&
    mcpServerCardRes.text &&
    mcpServerCardRes.text.includes('{') &&
    /serverInfo|tools|capabilities|endpoint/i.test(mcpServerCardRes.text)
  );
  discoveryChecks.push({
    id: 'mcp-server-card', name: 'MCP Server Card (.well-known/mcp/server-card.json)', layer: 'discovery',
    status: hasMcpServerCard ? 'pass' : 'na',
    score: hasMcpServerCard ? 1 : 0, maxScore: hasMcpServerCard ? 1 : 0, impact: 'optional',
    details: hasMcpServerCard
      ? 'Static MCP Server Card (SEP-2127) found at /.well-known/mcp/server-card.json.'
      : 'No static /.well-known/mcp/server-card.json published (optional SEP-2127 discovery metadata).',
    why: 'Publishes MCP server capabilities, version, and endpoints statically over HTTP GET without requiring a stateful POST handshake.',
    recommendation: 'Serve /.well-known/mcp/server-card.json for zero-handshake MCP indexing.',
    referenceUrl: 'https://modelcontextprotocol.io',
  });

  // 1.15 Agent Skills Index (SKILL.md / agent-skills)
  const hasSkillMd = Boolean(skillMdRes?.ok && skillMdRes.text && skillMdRes.text.trim().length > 40 && !skillMdRes.text.trim().startsWith('<!doctype'));
  const hasAgentSkillsJson = Boolean(agentSkillsRes?.ok && agentSkillsRes.text && agentSkillsRes.text.includes('{'));
  if (hasAgentSkillsJson || hasSkillMd) {
    discoveryChecks.push({
      id: 'agent-skills', name: 'Agent Skills Index (SKILL.md / agent-skills)', layer: 'discovery',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: hasAgentSkillsJson
        ? 'Agent skills registry found at /.well-known/agent-skills/index.json.'
        : 'Downloadable /SKILL.md instructions published for coding & workflow agents.',
      why: 'Publishes portable skill definitions so AI agents can learn your workflows and CLI/API patterns reliably.',
    });
  } else {
    discoveryChecks.push({
      id: 'agent-skills', name: 'Agent Skills Index (SKILL.md / agent-skills)', layer: 'discovery',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'No /.well-known/agent-skills/index.json or /SKILL.md detected (optional for developer/agent platforms).',
      why: 'Exposing /SKILL.md or /.well-known/agent-skills/index.json helps coding agents adopt your APIs with exact instructions.',
    });
  }

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 2: Access & Bot Ingestion (9 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const accessChecks: CheckResult[] = [];

  // 2.1 Markdown Content Negotiation
  const isMdContentType = (mdAcceptRes?.headers.get('content-type') || '').includes('text/markdown');
  const hasMdResponse = mdAcceptRes?.ok && (isMdContentType || (mdAcceptRes?.text && /^---\s*[\r\n]|^#\s+/m.test(mdAcceptRes.text)));
  if (hasMdResponse) {
    accessChecks.push({
      id: 'markdown-negotiation', name: 'Markdown Content Negotiation (Accept: text/markdown)', layer: 'access',
      status: 'pass', score: 3, maxScore: 3, impact: 'critical',
      details: 'Server respects Accept: text/markdown and returns clean markdown.',
      why: 'Serving Markdown to LLMs cuts HTML boilerplate from token context and reduces parsing errors, which keeps citation extraction clean.',
      referenceUrl: 'https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/',
    });
  } else {
    accessChecks.push({
      id: 'markdown-negotiation', name: 'Markdown Content Negotiation (Accept: text/markdown)', layer: 'access',
      status: 'fail', score: 0, maxScore: 3, impact: 'critical',
      details: 'Server returned HTML instead of Markdown when requested with Accept: text/markdown.',
      why: 'AI agents (like Cloudflare\'s Markdown for Agents, LangChain, and Claude) request text/markdown to avoid noisy HTML tags, scripts, and layout elements.',
      recommendation: 'When Accept contains text/markdown, respond with Content-Type: text/markdown and the page body in Markdown. Use the framework this site already has.',
      fixSnippet: { language: 'http', filename: 'Accept: text/markdown', code: `# Any stack\n# Request:  Accept: text/markdown\n# Response: Content-Type: text/markdown; charset=utf-8\n# Body: the same page, written in Markdown. Do not add a new framework for this.\n\n# Next.js only, if the app is already Next.js:\nimport { NextResponse } from 'next/server';\n\nexport function middleware(req: Request) {\n  const accept = req.headers.get('accept') || '';\n  if (!accept.includes('text/markdown')) return NextResponse.next();\n  const path = new URL(req.url).pathname;\n  const twin = path.endsWith('/') ? \`\${path}index.md\` : \`\${path}.md\`;\n  return NextResponse.rewrite(new URL(twin, req.url));\n}` },
      referenceUrl: 'https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/',
    });
  }

  // 2.2 Markdown URL Twins
  if (mdTwinRes?.ok && mdTwinRes.text && mdTwinRes.text.length > 50) {
    accessChecks.push({
      id: 'markdown-twins', name: 'Markdown URL Twins (/index.md)', layer: 'access',
      status: 'pass', score: 2, maxScore: 2, impact: 'important',
      details: 'Direct markdown URL twins detected (e.g. /index.md).',
      why: 'Provides static, deterministic URLs that AI agents can directly fetch and cache.',
      referenceUrl: 'https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/',
    });
  } else {
    accessChecks.push({
      id: 'markdown-twins', name: 'Markdown URL Twins (/index.md)', layer: 'access',
      status: 'warning', score: 0, maxScore: 2, impact: 'important',
      details: 'No direct .md URL twin served at /index.md.',
      why: 'Many LLM developer tools look for direct .md mirrors of documentation pages.',
      recommendation: 'Serve /index.md as Markdown for the homepage you already have. Do not invent extra pages.',
      fixSnippet: { language: 'markdown', filename: 'public/index.md', code: `# ${domain}\n\nReplace this with the homepage text, in Markdown.\n` },
      referenceUrl: 'https://developers.cloudflare.com/fundamentals/reference/markdown-for-agents/',
    });
  }

  // 2.3 Bot User-Agent Reachability
  const botUaOk = botUaRes?.ok && botUaRes.status === 200;
  const perplexityOk = perplexityUaRes?.ok && perplexityUaRes.status === 200;
  if (botUaOk && perplexityOk) {
    accessChecks.push({
      id: 'bot-ua-access', name: 'AI Agent User-Agent Reachability', layer: 'access',
      status: 'pass', score: 3, maxScore: 3, impact: 'critical',
      details: 'Server responded 200 OK to GPTBot and PerplexityBot User-Agents without WAF challenges.',
      why: 'Cloudflare and other WAFs often inadvertently block AI User-Agents with 403 Forbidden or JS CAPTCHAs, preventing real-time citations.',
      referenceUrl: 'https://platform.openai.com/docs/bots',
    });
  } else if (botUaOk || perplexityOk) {
    accessChecks.push({
      id: 'bot-ua-access', name: 'AI Agent User-Agent Reachability', layer: 'access',
      status: 'warning', score: 1, maxScore: 3, impact: 'critical',
      details: 'Partial reachability: one or more AI User-Agents were blocked or challenged.',
      why: 'Inconsistent WAF rules can prevent specific answer engines from indexing your site.',
      recommendation: 'Check your WAF rules and allow verified AI bot User-Agents.',
      referenceUrl: 'https://platform.openai.com/docs/bots',
    });
  } else {
    accessChecks.push({
      id: 'bot-ua-access', name: 'AI Agent User-Agent Reachability', layer: 'access',
      status: 'fail', score: 0, maxScore: 3, impact: 'critical',
      details: `Server returned ${botUaRes?.status || 'error'} when accessed with AI bot User-Agents.`,
      why: 'A WAF or security rule is blocking legitimate AI crawlers from accessing your content.',
      recommendation: 'Whitelist GPTBot, ClaudeBot, and PerplexityBot in your CDN/WAF security settings.',
      referenceUrl: 'https://platform.openai.com/docs/bots',
    });
  }

  // 2.4 Robots Meta & X-Robots-Tag AI Directives
  const metaRobots = getMetaContent('robots', homepageHtml).toLowerCase();
  const metaGooglebot = getMetaContent('googlebot', homepageHtml).toLowerCase();
  const fullRobotsDirectives = `${xRobotsTag} ${metaRobots} ${metaGooglebot}`;
  const isNoIndex = /noindex/i.test(fullRobotsDirectives);
  const isNoSnippet = /nosnippet/i.test(fullRobotsDirectives);
  const hasMaxSnippet = /max-snippet:-1|max-snippet:[1-9]\d{2,}/i.test(fullRobotsDirectives);
  const hasMaxImage = /max-image-preview:large/i.test(fullRobotsDirectives);

  if (!isNoIndex && !isNoSnippet && (hasMaxSnippet || hasMaxImage)) {
    accessChecks.push({
      id: 'robots-meta-ai', name: 'Robots Meta AI Citation Directives', layer: 'access',
      status: 'pass', score: 2, maxScore: 2, impact: 'critical',
      details: 'Robots meta directives include max-snippet and max-image-preview:large for rich AI citations.',
      why: 'Search engines and AI answer engines require max-snippet:-1 and max-image-preview:large to quote full answers and display rich visual preview cards.',
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
    });
  } else if (!isNoIndex && !isNoSnippet) {
    accessChecks.push({
      id: 'robots-meta-ai', name: 'Robots Meta AI Citation Directives', layer: 'access',
      status: 'pass', score: 1, maxScore: 2, impact: 'important',
      details: 'Content is indexable, but explicit max-snippet:-1 and max-image-preview:large are missing.',
      why: 'Adding max-snippet:-1 gives explicit permission to AI search engines to quote full paragraphs.',
      recommendation: 'Add max-snippet:-1 and max-image-preview:large to your robots meta tag.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">` },
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
    });
  } else {
    accessChecks.push({
      id: 'robots-meta-ai', name: 'Robots Meta AI Citation Directives', layer: 'access',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: `Restricted robots directive detected: ${fullRobotsDirectives.trim()}`,
      why: 'noindex or nosnippet directives completely block AI search engines from summarizing or citing your site.',
      recommendation: 'Remove noindex/nosnippet from your public production pages.',
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag',
    });
  }

  // 2.5 Link Discovery Headers
  const linkHeader = secHeaders?.get('link') || '';
  if (linkHeader.includes('rel="describedby"') || linkHeader.includes('rel="service-desc"') || linkHeader.includes('rel="alternate"')) {
    accessChecks.push({
      id: 'link-headers', name: 'HTTP Link Discovery Headers (RFC 8288)', layer: 'access',
      status: 'pass', score: 2, maxScore: 2, impact: 'recommended',
      details: 'HTTP Link headers found pointing to machine descriptions or OpenAPI specs.',
      why: 'RFC 8288 Link headers allow AI agents to discover OpenAPI specs and schemas from any HTTP response.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc8288',
    });
  } else {
    accessChecks.push({
      id: 'link-headers', name: 'HTTP Link Discovery Headers (RFC 8288)', layer: 'access',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No machine-readable Link headers found in HTTP response.',
      why: 'Link headers allow agents to find your OpenAPI spec or MCP endpoint on every single page request.',
      recommendation: 'Add a Link header pointing to your OpenAPI spec or ard.json.',
      fixSnippet: { language: 'http', filename: 'HTTP Header', code: `Link: <${origin}/openapi.json>; rel="service-desc", <${origin}/llms.txt>; rel="alternate"; type="text/markdown"` },
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc8288',
    });
  }

  // 2.6 RFC Rate-Limit Headers
  const hasRateLimit = Boolean(
    secHeaders?.get('ratelimit-limit') ||
    secHeaders?.get('x-ratelimit-limit') ||
    secHeaders?.get('ratelimit-remaining') ||
    secHeaders?.get('retry-after')
  );
  if (hasRateLimit) {
    accessChecks.push({
      id: 'rate-limit-headers', name: 'RFC Rate-Limit Headers', layer: 'access',
      status: 'pass', score: 2, maxScore: 2, impact: 'important',
      details: 'Rate-limit headers detected (RateLimit-Limit, Remaining, or Retry-After).',
      why: 'Rate-limit headers allow autonomous agents to dynamically pace requests and avoid triggering hard HTTP 429 lockouts.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers',
    });
  } else {
    accessChecks.push({
      id: 'rate-limit-headers', name: 'RFC Rate-Limit Headers', layer: 'access',
      status: 'warning', score: 0, maxScore: 2, impact: 'important',
      details: 'No standard RateLimit-* or Retry-After headers detected.',
      why: 'Without rate-limit headers, agents cannot estimate request budgets and may trigger automated bans.',
      recommendation: 'Include standard RFC RateLimit headers in your HTTP responses.',
      fixSnippet: { language: 'http', filename: 'HTTP Header', code: `RateLimit-Limit: 60\nRateLimit-Remaining: 59\nRateLimit-Reset: 60` },
      referenceUrl: 'https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-ratelimit-headers',
    });
  }

  // 2.7 Static Content / SSR Fallback (No-JS)
  const textContentLength = homepageHtml.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
                                       .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
                                       .replace(/<[^>]+>/g, ' ')
                                       .replace(/\s+/g, ' ').trim().length;
  const rawHtmlLength = homepageHtml.length || 1;
  const textToHtmlRatio = Math.round((textContentLength / rawHtmlLength) * 100);
  const looksLikeStaticShortPage = textContentLength >= 50 && textToHtmlRatio >= 10;

  if (textContentLength > 300) {
    accessChecks.push({
      id: 'access-js-hydration', name: 'SSR Content (No-JS Readiness)', layer: 'access',
      status: 'pass', score: 2, maxScore: 2, impact: 'critical',
      details: `Rich static content found in initial HTML (${textContentLength} text characters).`,
      why: 'Most AI search crawlers do not execute JavaScript. If your content requires client-side React/Vue hydration to render, AI bots will index an empty page.',
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
    });
  } else if (looksLikeStaticShortPage) {
    accessChecks.push({
      id: 'access-js-hydration', name: 'SSR Content (No-JS Readiness)', layer: 'access',
      status: 'warning', score: 1, maxScore: 2, impact: 'critical',
      details: `Short but static HTML (${textContentLength} text characters, ${textToHtmlRatio}% text-to-HTML). No-JS crawlers can read the page, but depth is thin.`,
      why: 'This is likely a brief static page, not an empty JS shell. Still worth adding more visible copy in the initial HTML if you want richer AI citations.',
      recommendation: 'Keep server-rendered/static HTML and add more substantive body text if the site warrants it.',
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
    });
  } else {
    accessChecks.push({
      id: 'access-js-hydration', name: 'SSR Content (No-JS Readiness)', layer: 'access',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: `Initial HTML has little extractable text (${textContentLength} characters, ${textToHtmlRatio}% text-to-HTML), consistent with a client-rendered shell.`,
      why: 'AI crawlers and agents do not execute JavaScript. Client-only Single Page Apps (SPAs) appear mostly blank to LLM search engines.',
      recommendation: 'Put the page\'s real visible text in the first HTML response. If the page is already static, expand that copy. If it is a client-rendered app, server-render or prerender the same copy. Do not add a framework only for this check.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<main>\n  <h1>${domain}</h1>\n  <p>Replace this paragraph with the page's real summary. Crawlers read this HTML and do not run JavaScript.</p>\n</main>` },
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
    });
  }

  // 2.8 Payload Compression
  const encoding = (secHeaders?.get('content-encoding') || '').toLowerCase();
  const hasModernCompression = encoding.includes('br') || encoding.includes('zstd') || encoding.includes('gzip');
  accessChecks.push({
    id: 'access-compression', name: 'Payload Compression (Brotli/Zstandard/Gzip)', layer: 'access',
    status: hasModernCompression ? 'pass' : 'warning',
    score: hasModernCompression ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasModernCompression
      ? `Payload compression active (${encoding || 'compressed'}).`
      : 'No standard compression header (br/gzip) returned in response.',
    why: 'Compressed payloads transfer faster, reducing network latency and latency-induced timeouts during agent tool calls.',
  });

  // 2.9 Text-to-HTML Content Density
  accessChecks.push({
    id: 'access-boilerplate-ratio', name: 'Text-to-HTML Ratio', layer: 'access',
    status: textToHtmlRatio >= 10 ? 'pass' : 'warning',
    score: textToHtmlRatio >= 10 ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: `Content density ratio: ${textToHtmlRatio}% text (${textContentLength} chars text / ${rawHtmlLength} chars HTML).`,
    why: 'Higher content density means AI agents spend fewer tokens on boilerplate and more on your actual content.',
  });

  // 2.10 HTTP Caching Policy (Cache-Control / ETag)
  const cacheControlHeader = secHeaders?.get('cache-control') || '';
  const etagHeader = secHeaders?.get('etag') || '';
  const hasGoodCaching = Boolean(cacheControlHeader && !/no-store/i.test(cacheControlHeader) && (/max-age=[1-9]|s-maxage=[1-9]|stale-while-revalidate/i.test(cacheControlHeader) || etagHeader));
  accessChecks.push({
    id: 'access-cache-control', name: 'HTTP Caching Policy (Cache-Control / ETag)', layer: 'access',
    status: hasGoodCaching ? 'pass' : 'warning',
    score: hasGoodCaching ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: cacheControlHeader
      ? `Cache-Control: ${cacheControlHeader}${etagHeader ? ' · ETag present' : ''}.`
      : 'No Cache-Control header returned on primary HTML document.',
    why: 'Proper HTTP caching speeds up repeat crawler and edge fetches under strict agent timeouts (RFC 9111).',
    recommendation: hasGoodCaching ? undefined : 'Set Cache-Control (e.g. public, max-age=0, stale-while-revalidate=60 or ETag) for fast revalidation.',
    referenceUrl: 'https://www.rfc-editor.org/rfc/rfc9111',
  });

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 3: Usability & Agent Interfaces (10 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const usabilityChecks: CheckResult[] = [];

  // 3.1 Model Context Protocol (MCP) Server
  const mcpOk = Boolean(
    (mcpWellKnownRes?.ok && mcpWellKnownRes.text.includes('jsonrpc')) ||
    (mcpApiRes?.ok && mcpApiRes.text.includes('jsonrpc'))
  );
  if (mcpOk) {
    usabilityChecks.push({
      id: 'mcp-server-live', name: 'Model Context Protocol (MCP) Server', layer: 'usability',
      status: 'pass', score: 3, maxScore: 3, impact: 'recommended',
      details: 'Live MCP Streamable HTTP server detected with valid JSON-RPC 2.0 initialize handshake.',
      why: 'MCP (Model Context Protocol) is the open standard backed by Anthropic and the AI ecosystem that allows Claude, Cursor, and autonomous agents to connect directly to your tools and data sources.',
      referenceUrl: 'https://spec.modelcontextprotocol.io',
    });
  } else {
    usabilityChecks.push({
      id: 'mcp-server-live', name: 'Model Context Protocol (MCP) Server', layer: 'usability',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No live MCP server found at /.well-known/mcp or /api/mcp.',
      why: 'An MCP server allows AI agents (Claude, Cursor, Antigravity) to directly execute tools, query your databases, and read your resources through an open protocol.',
      recommendation: 'Deploy an MCP Streamable HTTP endpoint at /.well-known/mcp.',
      referenceUrl: 'https://spec.modelcontextprotocol.io',
    });
  }

  // 3.2 MCP Schema Handshake Validation
  if (mcpOk) {
    const rawMcpText = mcpWellKnownRes?.text || mcpApiRes?.text || '';
    let parsedMcp: { result?: { protocolVersion?: string; capabilities?: Record<string, unknown> } } = {};
    try { parsedMcp = JSON.parse(rawMcpText); } catch { /* ignore */ }
    const hasCapabilities = Boolean(parsedMcp?.result?.capabilities);
    usabilityChecks.push({
      id: 'mcp-schema-handshake', name: 'MCP Schema Handshake Validation', layer: 'usability',
      status: hasCapabilities ? 'pass' : 'warning',
      score: hasCapabilities ? 2 : 1, maxScore: 2, impact: 'recommended',
      details: hasCapabilities
        ? `MCP initialized successfully with protocol version: ${parsedMcp.result?.protocolVersion || '2024-11-05'}.`
        : 'MCP responded to JSON-RPC probe but omitted standard capabilities dictionary.',
      why: 'Valid schema handshake ensures AI clients (Claude Desktop, Cursor) can negotiate supported tools and resources.',
      referenceUrl: 'https://spec.modelcontextprotocol.io',
    });
  } else {
    usabilityChecks.push({
      id: 'mcp-schema-handshake', name: 'MCP Schema Handshake Validation', layer: 'usability',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'Skipped: Relevant when active MCP server endpoints are present.',
      why: 'Evaluates MCP server capability negotiation.',
      referenceUrl: 'https://spec.modelcontextprotocol.io',
    });
  }

  // 3.3 OpenAPI Specification
  const activeOpenApiRes = (openapiRes?.ok && openapiRes.text.length > 50) ? openapiRes :
                           (openapiWellKnownRes?.ok && openapiWellKnownRes.text.length > 50) ? openapiWellKnownRes :
                           (openapiYamlRes?.ok && openapiYamlRes.text.length > 50) ? openapiYamlRes : null;
  if (activeOpenApiRes) {
    let isValidJson = false;
    let title = '';
    try {
      const parsed = JSON.parse(activeOpenApiRes.text);
      isValidJson = Boolean(parsed.openapi || parsed.swagger);
      title = parsed.info?.title || '';
    } catch {
      // Could be YAML
      if (activeOpenApiRes.text.includes('openapi:') || activeOpenApiRes.text.includes('swagger:')) {
        isValidJson = true;
      }
    }
    usabilityChecks.push({
      id: 'openapi-spec', name: 'OpenAPI Specification (openapi.json)', layer: 'usability',
      status: isValidJson ? 'pass' : 'warning',
      score: isValidJson ? 3 : 2, maxScore: 3, impact: 'recommended',
      details: isValidJson
        ? `Valid OpenAPI 3.x specification found${title ? ` (${title})` : ''} at /openapi.json.`
        : 'openapi.json exists but is not valid JSON or lacks openapi version field.',
      why: 'AI agents use OpenAPI schemas to automatically generate tool definitions, validate parameter types, and execute API calls without human coding.',
      referenceUrl: 'https://openapis.org',
    });
  } else {
    usabilityChecks.push({
      id: 'openapi-spec', name: 'OpenAPI Specification (openapi.json)', layer: 'usability',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No OpenAPI specification found at /openapi.json.',
      why: 'Without an OpenAPI spec, AI agents cannot reliably discover endpoint parameters, authentication requirements, or response schemas.',
      recommendation: 'Publish an OpenAPI 3.1 specification at /openapi.json.',
      referenceUrl: 'https://openapis.org',
    });
  }

  // 3.4 OpenAPI Parameter & Response Examples
  if (activeOpenApiRes) {
    const hasExamples = /"example":|"examples":/i.test(activeOpenApiRes.text);
    usabilityChecks.push({
      id: 'openapi-examples', name: 'OpenAPI Example Documentation', layer: 'usability',
      status: hasExamples ? 'pass' : 'warning',
      score: hasExamples ? 2 : 1, maxScore: 2, impact: 'recommended',
      details: hasExamples
        ? 'OpenAPI schema includes concrete parameter and response examples.'
        : 'OpenAPI schema detected, but lacks parameter/response examples.',
      why: 'LLMs perform better when tool definitions include realistic concrete examples alongside type definitions.',
      referenceUrl: 'https://openapis.org',
    });
  } else {
    usabilityChecks.push({
      id: 'openapi-examples', name: 'OpenAPI Example Documentation', layer: 'usability',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'Skipped: Relevant when OpenAPI specifications are present.',
      why: 'Example payloads prevent LLM parameter formatting errors during automated tool execution.',
      referenceUrl: 'https://openapis.org',
    });
  }

  // 3.5 Authentication & Access Specification
  if (authRes?.ok && authRes.text && authRes.text.length > 30) {
    usabilityChecks.push({
      id: 'auth-guide', name: 'Authentication & Access Guide (/auth.md)', layer: 'usability',
      status: 'pass', score: 2, maxScore: 2, impact: 'recommended',
      details: 'Machine-readable authentication guide found at /auth.md.',
      why: 'AI agents need clear, structured documentation on how to authenticate (API keys, OAuth2, keyless access, rate limits).',
    });
  } else {
    usabilityChecks.push({
      id: 'auth-guide', name: 'Authentication & Access Guide (/auth.md)', layer: 'usability',
      status: 'warning', score: 0, maxScore: 2, impact: 'recommended',
      details: 'No authentication guide found at /auth.md.',
      why: 'Clear authentication documentation prevents agent auth failures and keyless access confusion.',
      recommendation: 'Publish a concise /auth.md explaining how machines should authenticate or declaring keyless open access.',
      fixSnippet: { language: 'markdown', filename: 'public/auth.md', code: `# Authentication\n\nState the real access rule for ${domain}.\nIf this site has no API, say that. Do not invent endpoints.\nIf an API exists, document the real scheme (API key, OAuth, or open access) and the real rate limit.` },
    });
  }

  // 3.6 OAuth 2.0 Agent Discovery (body required: an empty 200 proves nothing)
  const oauthAuthOk = Boolean(oauthAuthServerRes?.ok && oauthAuthServerRes.text && oauthAuthServerRes.text.length > 20);
  const oauthProtectedOk = Boolean(oauthProtectedRes?.ok && oauthProtectedRes.text && oauthProtectedRes.text.length > 20);
  if (oauthAuthOk || oauthProtectedOk) {
    usabilityChecks.push({
      id: 'oauth-agent-discovery', name: 'OAuth 2.0 Agent Discovery (RFC 8414)', layer: 'usability',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'OAuth 2.0 Authorization Server / Protected Resource metadata detected.',
      why: 'Enables autonomous token negotiation and secure delegated agent authorization without hardcoded API keys.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc8414',
    });
  } else {
    usabilityChecks.push({
      id: 'oauth-agent-discovery', name: 'OAuth 2.0 Agent Discovery (RFC 8414)', layer: 'usability',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No RFC 8414 OAuth 2.0 metadata found at /.well-known/oauth-authorization-server.',
      why: 'OAuth metadata discovery allows automated agent tool servers to negotiate scoped access.',
      recommendation: 'Provide RFC 8414 metadata if your API requires authenticated user authorization.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc8414',
    });
  }

  // 3.6.5 OpenID Connect Discovery
  const hasOidc = Boolean(oidcRes?.ok && oidcRes.text && oidcRes.text.includes('issuer'));
  usabilityChecks.push({
    id: 'oidc-discovery', name: 'OpenID Connect Discovery (openid-configuration)', layer: 'usability',
    status: hasOidc ? 'pass' : 'na',
    score: hasOidc ? 1 : 0, maxScore: hasOidc ? 1 : 0, impact: 'optional',
    details: hasOidc
      ? 'OpenID Connect discovery document published at /.well-known/openid-configuration.'
      : 'No OpenID Connect metadata at /.well-known/openid-configuration (optional for identity providers).',
    why: 'Allows agents and SDKs to dynamically resolve JWKS keys, token endpoints, and supported scopes.',
    referenceUrl: 'https://openid.net/specs/openid-connect-discovery-1_0.html',
  });

  // 3.7 Text and Data Mining Rights (TDMRep)
  if (tdmrepRes?.ok && tdmrepRes.text) {
    usabilityChecks.push({
      id: 'tdmrep', name: 'Text & Data Mining Rights (tdmrep.json)', layer: 'usability',
      status: 'pass', score: 1, maxScore: 1, impact: 'recommended',
      details: 'W3C TDMRep reservation detected at /.well-known/tdmrep.json.',
      why: 'The W3C TDM Reservation Protocol provides legal and technical clarity on AI text and data mining rights under EU and international copyright frameworks.',
      referenceUrl: 'https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/',
    });
  } else {
    usabilityChecks.push({
      id: 'tdmrep', name: 'Text & Data Mining Rights (tdmrep.json)', layer: 'usability',
      status: 'warning', score: 0, maxScore: 1, impact: 'recommended',
      details: 'No TDMRep file found at /.well-known/tdmrep.json.',
      why: 'Declaring TDM rights provides explicit machine-readable copyright terms for AI training vs inference.',
      recommendation: 'Add a tdmrep.json file declaring your text and data mining policies.',
      referenceUrl: 'https://www.w3.org/community/reports/tdmrep/CG-FINAL-tdmrep-20240510/',
    });
  }

  // 3.8 Standardized Error Formatting (RFC 7807)
  const isProblemJson = Boolean(apiRootRes && (apiRootRes.headers.get('content-type') || '').includes('application/problem+json'));
  if (isProblemJson) {
    usabilityChecks.push({
      id: 'rfc-7807-errors', name: 'Standardized Error Formatting (RFC 7807)', layer: 'usability',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'RFC 7807 problem+json error formatting detected.',
      why: 'When AI tool calls fail, structured RFC 7807 error objects allow the agent to self-correct parameters rather than aborting the task.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc7807',
    });
  } else {
    usabilityChecks.push({
      id: 'rfc-7807-errors', name: 'Standardized Error Formatting (RFC 7807)', layer: 'usability',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'Skipped: Relevant when active API endpoints are exposed.',
      why: 'When AI tool calls fail, structured RFC 7807 error objects allow the agent to self-correct parameters rather than aborting the task.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc7807',
    });
  }

  // 3.9 API Dry-Run / Idempotency
  const supportsDryRun = Boolean(activeOpenApiRes && /"dry_run"|"dryRun"|"validate_only"|"idempotency_key"|"Idempotency-Key"/i.test(activeOpenApiRes.text));
  if (activeOpenApiRes) {
    usabilityChecks.push({
      id: 'api-dry-run', name: 'API Dry-Run & Idempotency Support', layer: 'usability',
      status: supportsDryRun ? 'pass' : 'warning',
      score: supportsDryRun ? 1 : 0, maxScore: 1, impact: 'recommended',
      details: supportsDryRun
        ? 'OpenAPI schema specifies dry-run parameters or idempotency headers.'
        : 'No dry-run parameters or idempotency keys detected in API specifications.',
      why: 'Autonomous agents need dry-run and idempotency validation to safely simulate state changes before executing financial or mutating actions.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header',
    });
  } else {
    usabilityChecks.push({
      id: 'api-dry-run', name: 'API Dry-Run & Idempotency Support', layer: 'usability',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'Skipped: Relevant when OpenAPI specifications are present.',
      why: 'Autonomous agents need dry-run and idempotency validation to safely simulate state changes before executing financial or mutating actions.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/draft-ietf-httpapi-idempotency-key-header',
    });
  }

  // 3.10 CORS Configuration for AI Interfaces
  const acao = (homepageRes?.headers.get('access-control-allow-origin') ||
                apiRootRes?.headers.get('access-control-allow-origin') ||
                openapiRes?.headers.get('access-control-allow-origin') || '').trim();
  const corsOpen = acao === '*' || acao.length > 0;
  usabilityChecks.push({
    id: 'api-cors-ai', name: 'CORS Configuration for AI Interfaces', layer: 'usability',
    status: corsOpen ? 'pass' : 'warning',
    score: corsOpen ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: corsOpen
      ? `CORS headers present: Access-Control-Allow-Origin: ${acao}`
      : 'No CORS headers detected on public endpoints.',
    why: 'Enables browser-based AI agents, web workers, and WebAssembly LLM runtimes to query your public endpoints directly.',
    referenceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS',
  });

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 4: Security & Integrity (11 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const securityChecks: CheckResult[] = [];

  // 4.1 HTTPS / TLS (scheme alone is not proof: require a completed TLS fetch)
  const httpsWorks = Boolean(
    isHttps && (homepageRes || mdAcceptRes || robotsRes || sitemapRes || openapiRes)
  );
  securityChecks.push({
    id: 'https-tls', name: 'HTTPS & TLS Transport Security', layer: 'security',
    status: httpsWorks ? 'pass' : 'fail',
    score: httpsWorks ? 3 : 0, maxScore: 3, impact: 'critical',
    details: httpsWorks ? 'Domain serves traffic over secure HTTPS.' : 'Domain did not complete any request over HTTPS.',
    why: 'AI agents and search crawlers expect secure HTTPS endpoints for tool execution and data exchange.',
  });

  // 4.2 HSTS
  const hasHsts = Boolean(hsts && hsts.includes('max-age'));
  const hstsPreload = Boolean(hsts && hsts.includes('preload'));
  securityChecks.push({
    id: 'hsts', name: 'HTTP Strict Transport Security (HSTS)', layer: 'security',
    status: hasHsts ? 'pass' : 'warning',
    score: hasHsts ? (hstsPreload ? 2 : 1) : 0, maxScore: 2, impact: 'important',
    details: hasHsts
      ? `HSTS enabled: ${hsts}${hstsPreload ? ' (preload ready)' : ''}.`
      : 'Strict-Transport-Security header is missing.',
    why: 'HSTS ensures that connections cannot be downgraded to insecure plaintext HTTP.',
    recommendation: hasHsts ? undefined : 'Add a Strict-Transport-Security header with at least 1 year max-age.',
    fixSnippet: hasHsts ? undefined : { language: 'http', filename: 'HTTP Header', code: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload` },
  });

  // 4.3 Content Security Policy (CSP)
  const hasCsp = Boolean(csp && csp.length > 10);
  securityChecks.push({
    id: 'csp', name: 'Content Security Policy (CSP)', layer: 'security',
    status: hasCsp ? 'pass' : 'warning',
    score: hasCsp ? 2 : 0, maxScore: 2, impact: 'important',
    details: hasCsp ? 'Content-Security-Policy header is configured.' : 'No Content-Security-Policy header detected.',
    why: 'A CSP protects against XSS, data injection, and malicious script execution in agent webview environments.',
    recommendation: hasCsp ? undefined : 'Configure a Content-Security-Policy header restricting script and connect sources.',
  });

  // 4.4 X-Content-Type-Options
  const hasXcto = xcto.toLowerCase().includes('nosniff');
  securityChecks.push({
    id: 'xcto', name: 'MIME Sniffing Protection (X-Content-Type-Options)', layer: 'security',
    status: hasXcto ? 'pass' : 'warning',
    score: hasXcto ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasXcto ? 'X-Content-Type-Options: nosniff is set.' : 'X-Content-Type-Options header is missing.',
    why: 'Prevents MIME-sniffing attacks from misinterpreting text payloads as executable code.',
    fixSnippet: hasXcto ? undefined : { language: 'http', filename: 'HTTP Header', code: `X-Content-Type-Options: nosniff` },
  });

  // 4.5 Clickjacking Protection
  const hasXfo = Boolean(xfo || (csp && csp.includes('frame-ancestors')));
  securityChecks.push({
    id: 'frame-protection', name: 'Clickjacking Protection (X-Frame-Options / frame-ancestors)', layer: 'security',
    status: hasXfo ? 'pass' : 'warning',
    score: hasXfo ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasXfo ? 'Clickjacking protection is configured.' : 'No X-Frame-Options or frame-ancestors directive detected.',
    why: 'Prevents unauthorized embedding of your interface inside malicious iframes.',
  });

  // 4.6 Referrer-Policy
  const hasRp = Boolean(rp && rp.length > 0);
  securityChecks.push({
    id: 'referrer-policy', name: 'Referrer-Policy Header', layer: 'security',
    status: hasRp ? 'pass' : 'warning',
    score: hasRp ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasRp ? `Referrer-Policy is set: ${rp}` : 'Referrer-Policy header is missing.',
    why: 'Controls how much referrer information is leaked to third-party endpoints during outbound requests.',
    fixSnippet: hasRp ? undefined : { language: 'http', filename: 'HTTP Header', code: `Referrer-Policy: strict-origin-when-cross-origin` },
  });

  // 4.7 Permissions-Policy
  const hasPp = Boolean(pp && pp.length > 0);
  securityChecks.push({
    id: 'permissions-policy', name: 'Permissions-Policy Header', layer: 'security',
    status: hasPp ? 'pass' : 'warning',
    score: hasPp ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasPp ? 'Permissions-Policy is configured.' : 'Permissions-Policy header is missing.',
    why: 'Restricts access to browser APIs (camera, microphone, geolocation) in automated agent contexts.',
  });

  // 4.8 RFC 9116 security.txt
  if (activeSecurityTxtRes?.ok && activeSecurityTxtRes.text && activeSecurityTxtRes.text.includes('Contact:')) {
    securityChecks.push({
      id: 'security-txt', name: 'Security Vulnerability Contact (RFC 9116)', layer: 'security',
      status: 'pass', score: 2, maxScore: 2, impact: 'important',
      details: 'Valid RFC 9116 security.txt found at /.well-known/security.txt with Contact directive.',
      why: 'security.txt provides a standardized machine-readable way for security researchers to report vulnerabilities.',
      referenceUrl: 'https://securitytxt.org',
    });
  } else {
    securityChecks.push({
      id: 'security-txt', name: 'Security Vulnerability Contact (RFC 9116)', layer: 'security',
      status: 'warning', score: 0, maxScore: 2, impact: 'important',
      details: 'No valid security.txt found at /.well-known/security.txt.',
      why: 'RFC 9116 security.txt allows automated security scanners and AI safety auditors to route vulnerability disclosures securely.',
      recommendation: 'Publish an RFC 9116 security.txt file at /.well-known/security.txt.',
      fixSnippet: { language: 'text', filename: 'public/.well-known/security.txt', code: `Contact: mailto:REPLACE_WITH_A_REAL_SECURITY_ADDRESS\nExpires: ${new Date(Date.now() + 365*24*3600*1000).toISOString()}\nPreferred-Languages: en` },
      referenceUrl: 'https://securitytxt.org',
    });
  }

  // 4.9 Cryptographic HTTP Signatures Directory (RFC 9421)
  if (httpSignaturesRes?.ok) {
    securityChecks.push({
      id: 'security-signatures', name: 'HTTP Message Signatures Directory (RFC 9421)', layer: 'security',
      status: 'pass', score: 1, maxScore: 1, impact: 'optional',
      details: 'RFC 9421 HTTP Message Signatures directory detected.',
      why: 'Enables end-to-end cryptographic verification of agent-to-agent requests and responses.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc9421',
    });
  } else {
    securityChecks.push({
      id: 'security-signatures', name: 'HTTP Message Signatures Directory (RFC 9421)', layer: 'security',
      status: 'warning', score: 0, maxScore: 1, impact: 'optional',
      details: 'No HTTP Message Signatures directory at /.well-known/http-message-signatures-directory.',
      why: 'RFC 9421 standardizes cryptographic non-repudiation for autonomous agents.',
      recommendation: 'Consider adding RFC 9421 signature keys if handling financial transactions.',
      referenceUrl: 'https://datatracker.ietf.org/doc/html/rfc9421',
    });
  }

  // 4.10 C2PA Content Credentials
  const hasC2pa = Boolean(homepageHtml && (homepageHtml.includes('application/c2pa') || homepageHtml.includes('c2pa.org')));
  securityChecks.push({
    id: 'security-c2pa', name: 'Content Provenance & Credentials (C2PA)', layer: 'security',
    status: hasC2pa ? 'pass' : 'warning',
    score: hasC2pa ? 1 : 0, maxScore: 1, impact: 'optional',
    details: hasC2pa ? 'C2PA content provenance metadata detected.' : 'No C2PA provenance manifest detected in HTML or media assets.',
    why: 'The Coalition for Content Provenance and Authenticity (C2PA) standard embeds cryptographic provenance into media.',
    referenceUrl: 'https://c2pa.org',
  });

  // 4.11 AI Safety & Vulnerability Policy
  const mentionsAiSafety = Boolean(
    (securityTxtRes?.text && /AI|LLM|Agent|Prompt-Injection/i.test(securityTxtRes.text)) ||
    (termsRes?.text && /AI|Safety|Model/i.test(termsRes.text))
  );
  securityChecks.push({
    id: 'security-ai-disclosure', name: 'AI Safety Vulnerability Policy', layer: 'security',
    status: mentionsAiSafety ? 'pass' : 'warning',
    score: mentionsAiSafety ? 1 : 0, maxScore: 1, impact: 'optional',
      details: mentionsAiSafety
      ? 'Security or terms text mentions AI safety, prompt injection, or automated agent handling (keyword match, not a verified policy).'
      : 'Security disclosures do not explicitly address AI or prompt-injection vulnerability reporting.',
    why: 'Helps red-teamers and researchers report prompt injection, SSRF, or tool-calling security flaws responsibly.',
    referenceUrl: 'https://owasp.org/www-project-top-10-for-large-language-model-applications/',
  });

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 5: SEO, Google Search & AI Citations (15 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const seoChecks: CheckResult[] = [];

  // 5.1 Title Tag
  const titleMatch = homepageHtml.match(/<title[^>]*>([^<]+)<\/title>/i);
  const titleText = titleMatch ? titleMatch[1].trim() : '';
  if (titleText.length >= 10 && titleText.length <= 75) {
    seoChecks.push({
      id: 'title-tag', name: 'Document Title Tag Optimization', layer: 'seo',
      status: 'pass', score: 2, maxScore: 2, impact: 'critical',
      details: `Optimized title tag found (${titleText.length} characters): "${titleText}".`,
      why: 'The <title> tag is the primary anchor used by Google Search and AI answer engines to understand the primary topic of a page.',
      referenceUrl: 'https://developers.google.com/search/docs/appearance/title-link',
    });
  } else if (titleText.length > 0) {
    seoChecks.push({
      id: 'title-tag', name: 'Document Title Tag Optimization', layer: 'seo',
      status: 'warning', score: 1, maxScore: 2, impact: 'critical',
      details: `Title tag exists but has sub-optimal length (${titleText.length} characters): "${titleText}". Ideal length is 10-75 characters.`,
      why: 'Overly long titles are truncated in Google Search snippets and AI citation badges.',
      recommendation: 'Keep title tags between 10 and 75 characters with clear branding.',
      referenceUrl: 'https://developers.google.com/search/docs/appearance/title-link',
    });
  } else {
    seoChecks.push({
      id: 'title-tag', name: 'Document Title Tag Optimization', layer: 'seo',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: 'No <title> tag found in HTML document.',
      why: 'Pages without a title tag suffer severe ranking penalties in Google and are difficult for LLMs to categorize.',
      recommendation: 'Add a descriptive <title> tag to your HTML <head>.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<title>REPLACE: 10-75 characters with ${domain} and the real page topic</title>` },
      referenceUrl: 'https://developers.google.com/search/docs/appearance/title-link',
    });
  }

  // 5.2 Meta Description
  const metaDesc = getMetaContent('description', homepageHtml);
  if (metaDesc.length >= 50 && metaDesc.length <= 170) {
    seoChecks.push({
      id: 'meta-description', name: 'Meta Description Optimization', layer: 'seo',
      status: 'pass', score: 2, maxScore: 2, impact: 'critical',
      details: `Optimized meta description found (${metaDesc.length} characters): "${metaDesc.slice(0, 80)}...".`,
      why: 'Search engines and AI summary generators use the meta description as an authoritative passage for preliminary snippet generation.',
      referenceUrl: 'https://developers.google.com/search/docs/appearance/snippet',
    });
  } else if (metaDesc.length > 0) {
    seoChecks.push({
      id: 'meta-description', name: 'Meta Description Optimization', layer: 'seo',
      status: 'warning', score: 1, maxScore: 2, impact: 'critical',
      details: `Meta description found but length (${metaDesc.length} chars) is outside the 50-170 char pass band.`,
      why: 'Short descriptions lack sufficient context; long descriptions are truncated in search results.',
      recommendation: 'Tune meta descriptions to be between 50 and 170 characters.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<meta name="description" content="REPLACE: 50-170 characters. Current draft is ${metaDesc.length} chars: ${metaDesc.slice(0, 120).replace(/"/g, "'")}${metaDesc.length > 120 ? '…' : ''}">` },
      referenceUrl: 'https://developers.google.com/search/docs/appearance/snippet',
    });
  } else {
    seoChecks.push({
      id: 'meta-description', name: 'Meta Description Optimization', layer: 'seo',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: 'No <meta name="description"> tag found in HTML.',
      why: 'Without a meta description, search engines must guess snippet text, often selecting irrelevant navigation elements.',
      recommendation: 'Add a concise meta description summarizing this site. Write it from the real homepage, in 50 to 170 characters.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<meta name="description" content="${titleText ? `REPLACE: 50-170 characters summarizing the page titled ${titleText}.` : `REPLACE: 50-170 characters describing what ${domain} actually does.`}">` },
      referenceUrl: 'https://developers.google.com/search/docs/appearance/snippet',
    });
  }

  // 5.3 Canonical URL Declaration
  const canonicalMatch = homepageHtml.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i)
                      || homepageHtml.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
  const canonicalUrl = canonicalMatch ? canonicalMatch[1] : '';
  const hasValidCanonical = Boolean(canonicalUrl && (canonicalUrl.startsWith('http://') || canonicalUrl.startsWith('https://') || canonicalUrl.startsWith('/')));
  if (hasValidCanonical) {
    seoChecks.push({
      id: 'canonical', name: 'Canonical URL Declaration', layer: 'seo',
      status: 'pass', score: 2, maxScore: 2, impact: 'critical',
      details: `Valid canonical URL declared: ${canonicalUrl}`,
      why: 'Canonical URLs prevent duplicate content issues, consolidate search authority, and tell AI models which URL to cite.',
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls',
    });
  } else {
    seoChecks.push({
      id: 'canonical', name: 'Canonical URL Declaration', layer: 'seo',
      status: 'fail', score: 0, maxScore: 2, impact: 'critical',
      details: 'No <link rel="canonical"> tag found in HTML head.',
      why: 'Missing canonical tags can lead to split page rank and duplicate citation URLs across search engines.',
      recommendation: 'Add a self-referential canonical link tag to every page.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<link rel="canonical" href="${url}">` },
      referenceUrl: 'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls',
    });
  }

  // 5.4 HTML Language Declaration (BCP 47)
  const langMatch = homepageHtml.match(/<html[^>]+lang=["']([^"']+)["']/i);
  const langCode = langMatch ? langMatch[1].trim() : '';
  if (langCode.length >= 2) {
    seoChecks.push({
      id: 'html-lang', name: 'HTML Language Tag (BCP 47)', layer: 'seo',
      status: 'pass', score: 1, maxScore: 1, impact: 'important',
      details: `HTML language attribute specified: lang="${langCode}".`,
      why: 'Language tags help AI crawlers and translation models process content in the correct linguistic context.',
      referenceUrl: 'https://www.w3.org/International/questions/qa-html-language-declarations',
    });
  } else {
    seoChecks.push({
      id: 'html-lang', name: 'HTML Language Tag (BCP 47)', layer: 'seo',
      status: 'warning', score: 0, maxScore: 1, impact: 'important',
      details: 'No lang attribute found on <html> element.',
      why: 'Missing language tags can cause AI models to misclassify page language during search indexing.',
      recommendation: 'Add lang="en" (or your primary language) to the <html> tag.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<html lang="en">` },
      referenceUrl: 'https://www.w3.org/International/questions/qa-html-language-declarations',
    });
  }

  // 5.5 Brand Favicon & Touch Icon
  const hasFavicon = Boolean(
    (faviconRes?.ok && faviconRes.status === 200) ||
    homepageHtml.match(/<link[^>]+rel=["'](?:shortcut )?icon["']/i) ||
    homepageHtml.match(/<link[^>]+rel=["']apple-touch-icon["']/i)
  );
  seoChecks.push({
    id: 'favicon-branding', name: 'Visual Brand Favicon & Citation Badges', layer: 'seo',
    status: hasFavicon ? 'pass' : 'warning',
    score: hasFavicon ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasFavicon
      ? 'Brand icon / favicon detected for visual search badge attribution.'
      : 'No standard favicon.ico or <link rel="icon"> detected.',
    why: 'Many answer engines display your site favicon next to citations for brand trust.',
    referenceUrl: 'https://developers.google.com/search/docs/appearance/favicon-in-search',
  });

  // 5.6 Open Graph Social Tags
  const ogTitle = getMetaContent('og:title', homepageHtml);
  const ogDesc  = getMetaContent('og:description', homepageHtml);
  const ogImage = getMetaContent('og:image', homepageHtml);
  const hasOg = Boolean(ogTitle && (ogDesc || ogImage));
  if (hasOg) {
    seoChecks.push({
      id: 'og-tags', name: 'Open Graph Social Metadata', layer: 'seo',
      status: 'pass', score: 2, maxScore: 2, impact: 'important',
      details: `Complete Open Graph tags found (og:title: "${ogTitle.slice(0, 40)}...", og:image: ${ogImage ? 'present' : 'none'}).`,
      why: 'Open Graph tags control how your content appears when shared across social networks, messaging apps, and AI preview cards.',
      referenceUrl: 'https://ogp.me',
    });
  } else {
    seoChecks.push({
      id: 'og-tags', name: 'Open Graph Social Metadata', layer: 'seo',
      status: 'fail', score: 0, maxScore: 2, impact: 'important',
      details: 'Missing essential Open Graph tags (og:title, og:description, or og:image).',
      why: 'Without Open Graph tags, social platforms and AI search engines cannot generate rich link previews.',
      recommendation: 'Add og:title, og:description, og:image, and og:url to your HTML <head>.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<meta property="og:title" content="${titleText || domain}">\n<meta property="og:description" content="${metaDesc || 'REPLACE: match the real homepage summary in 50-170 characters'}">\n<meta property="og:url" content="${url}">\n<meta property="og:image" content="REPLACE_WITH_A_REAL_ABSOLUTE_IMAGE_URL">\n<meta property="og:type" content="website">` },
      referenceUrl: 'https://ogp.me',
    });
  }

  // 5.7 Twitter / X Card Metadata
  const twitterCard = getMetaContent('twitter:card', homepageHtml);
  const twitterTitle = getMetaContent('twitter:title', homepageHtml);
  const hasTwitter = Boolean(twitterCard || twitterTitle);
  seoChecks.push({
    id: 'twitter-cards', name: 'Twitter / X Card Metadata', layer: 'seo',
    status: hasTwitter ? 'pass' : 'warning',
    score: hasTwitter ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasTwitter
      ? `Twitter Card metadata configured: twitter:card="${twitterCard || 'summary_large_image'}".`
      : 'No twitter:card tags detected.',
    why: 'Ensures rich media previews when links are shared on X / Twitter and cited in AI chatbots.',
    fixSnippet: hasTwitter ? undefined : { language: 'html', filename: 'index.html', code: `<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${titleText || domain}">\n<meta name="twitter:description" content="${metaDesc || 'REPLACE: same summary as meta description'}">` },
  });

  // 5.8 JSON-LD Structured Data
  const jsonLdBlocks: unknown[] = [];
  const jsonLdMatches = homepageHtml.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const m of jsonLdMatches) {
    try { jsonLdBlocks.push(JSON.parse(m[1])); } catch { /* ignore */ }
  }
  const hasJsonLd = jsonLdBlocks.length > 0;
  if (hasJsonLd) {
    seoChecks.push({
      id: 'json-ld', name: 'JSON-LD Structured Data (schema.org)', layer: 'seo',
      status: 'pass', score: 3, maxScore: 3, impact: 'critical',
      details: `Valid JSON-LD schema found (${jsonLdBlocks.length} block(s)).`,
      why: 'JSON-LD provides unambiguous machine-readable entity definitions that Google Search and LLM Knowledge Graphs rely on for structured facts and rich answers.',
      referenceUrl: 'https://schema.org',
    });
  } else {
    seoChecks.push({
      id: 'json-ld', name: 'JSON-LD Structured Data (schema.org)', layer: 'seo',
      status: 'fail', score: 0, maxScore: 3, impact: 'critical',
      details: 'No JSON-LD structured data found in HTML document.',
      why: 'Without schema markup, AI systems must infer entities through statistical extraction, which is error-prone.',
      recommendation: 'Add a schema.org JSON-LD script defining your Organization or WebSite entity.',
      fixSnippet: { language: 'html', filename: 'index.html', code: `<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebSite",\n  "name": "${domain}",\n  "url": "${origin}",\n  "description": "${metaDesc || 'REPLACE with the real site description'}"\n}\n</script>` },
      referenceUrl: 'https://schema.org',
    });
  }

  // 5.9 Schema Entity Graph Linking (@graph)
  const hasGraphLinking = Boolean(
    homepageHtml.includes('"@graph"') ||
    homepageHtml.includes('"isPartOf"') ||
    homepageHtml.includes('"mainEntity"') ||
    homepageHtml.includes('"author"')
  );
  seoChecks.push({
    id: 'seo-schema-graph', name: 'Entity Graph Linking (@graph / isPartOf)', layer: 'seo',
    status: hasGraphLinking ? 'pass' : 'warning',
    score: hasGraphLinking ? 2 : 0, maxScore: 2, impact: 'important',
    details: hasGraphLinking
      ? 'Structured data interconnects entities using @graph, isPartOf, or mainEntity.'
      : 'JSON-LD blocks do not interconnect related entities into a unified graph.',
    why: 'Connecting WebPage -> WebSite -> Organization/Person allows LLM knowledge graphs to resolve unambiguous corporate and author ownership.',
    referenceUrl: 'https://schema.org',
  });

  // 5.10 Extended Rich Schemas
  const rawSchemaText = homepageHtml;
  const hasRichSchemas = /"FAQPage"|"HowTo"|"Article"|"BlogPosting"|"SoftwareApplication"|"WebApplication"|"Course"|"DefinedTermSet"|"BreadcrumbList"/i.test(rawSchemaText);
  seoChecks.push({
    id: 'seo-rich-schemas', name: 'Extended Schema Types (FAQ, Article, Software)', layer: 'seo',
    status: hasRichSchemas ? 'pass' : 'warning',
    score: hasRichSchemas ? 2 : 0, maxScore: 2, impact: 'recommended',
    details: hasRichSchemas
      ? 'Rich domain-specific Schema.org types detected (FAQPage, Article, Software, Course, or BreadcrumbList).'
      : 'Only basic WebSite schemas detected; no specialized domain schemas found.',
    why: 'FAQPage, Article, and HowTo schemas enable Google Rich Snippets and give AI answer engines structured Q&A pairs for direct citation.',
    referenceUrl: 'https://developers.google.com/search/docs/appearance/structured-data/search-gallery',
  });

  // 5.11 Author Authority & E-E-A-T Signals (sameAs links)
  const hasEeat = Boolean(
    homepageHtml.includes('"sameAs"') ||
    homepageHtml.includes('wikidata.org') ||
    homepageHtml.includes('orcid.org') ||
    homepageHtml.includes('scholar.google.com') ||
    (homepageHtml.includes('"Person"') && homepageHtml.includes('"name"'))
  );
  seoChecks.push({
    id: 'seo-author-eeat', name: 'Author Authority & E-E-A-T Signals (sameAs)', layer: 'seo',
    status: hasEeat ? 'pass' : 'warning',
    score: hasEeat ? 2 : 0, maxScore: 2, impact: 'important',
    details: hasEeat
      ? 'Author/Entity profiles include E-E-A-T credentials and authoritative sameAs disambiguation links.'
      : 'No author sameAs entity links (Wikidata, Wikipedia, ORCID, Scholar) found in Schema.',
    why: 'AI search engines evaluate author Experience, Expertise, Authoritativeness, and Trustworthiness (E-E-A-T) using sameAs links to verify real-world knowledge graphs.',
    recommendation: 'Add sameAs links pointing to verified Wikipedia, Wikidata, LinkedIn, and Scholar profiles in your Person/Organization schema.',
    referenceUrl: 'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
  });

  // 5.12 Answer-First Inverted Pyramid Content Hierarchy
  const hasStructuredHeadings = Boolean(
    homepageHtml.match(/<h1[^>]*>/i) &&
    homepageHtml.match(/<h2[^>]*>/i)
  );
  seoChecks.push({
    id: 'seo-answer-first', name: 'Answer-First Heading Structure (H1 -> H2)', layer: 'seo',
    status: hasStructuredHeadings ? 'pass' : 'warning',
    score: hasStructuredHeadings ? 2 : 0, maxScore: 2, impact: 'important',
    details: hasStructuredHeadings
      ? 'Clear semantic heading hierarchy found (distinct <h1> and structured <h2> tags).'
      : 'Missing standard <h1> or <h2> heading tags in DOM structure.',
    why: 'AI answer engines extract answers paragraph by paragraph beneath structured heading anchors.',
    referenceUrl: 'https://developers.google.com/search/docs/appearance/visual-elements-gallery',
  });

  // 5.13 Multimodal Image Optimization
  const hasImgTags = homepageHtml.includes('<img');
  const hasAltAttributes = Boolean(homepageHtml.match(/<img[^>]+alt=["'][^"']+["']/i));
  if (!hasImgTags) {
    seoChecks.push({
      id: 'seo-multimodal', name: 'Multimodal Image Alt Optimization', layer: 'seo',
      status: 'pass', score: 1, maxScore: 1, impact: 'recommended',
      details: 'No image tags detected on homepage.',
      why: 'Ensures vision models and screen readers can understand graphical assets.',
    });
  } else if (hasAltAttributes) {
    seoChecks.push({
      id: 'seo-multimodal', name: 'Multimodal Image Alt Optimization', layer: 'seo',
      status: 'pass', score: 1, maxScore: 1, impact: 'recommended',
      details: 'Image tags include descriptive alt attributes for vision models and accessibility.',
      why: 'Multimodal AI models (GPT-4o, Gemini) use alt text to understand visual content and generate image-grounded answers.',
      referenceUrl: 'https://developers.google.com/search/docs/appearance/google-images',
    });
  } else {
    seoChecks.push({
      id: 'seo-multimodal', name: 'Multimodal Image Alt Optimization', layer: 'seo',
      status: 'warning', score: 0, maxScore: 1, impact: 'recommended',
      details: 'Images detected without descriptive alt attributes.',
      why: 'Missing alt attributes prevent multimodal search models from indexing your images.',
      recommendation: 'Add meaningful alt attributes describing image contents to all <img> tags.',
      referenceUrl: 'https://developers.google.com/search/docs/appearance/google-images',
    });
  }

  // 5.14 Content Freshness & Revision Indicators
  const hasFreshness = Boolean(
    homepageHtml.match(/"dateModified"\s*:\s*"[^"]+"/i) ||
    homepageHtml.match(/"datePublished"\s*:\s*"[^"]+"/i) ||
    homepageHtml.match(/last_updated|lastmod|published_time/i)
  );
  seoChecks.push({
    id: 'seo-freshness', name: 'Content Freshness & Revision Dates', layer: 'seo',
    status: hasFreshness ? 'pass' : 'warning',
    score: hasFreshness ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasFreshness
      ? 'Explicit ISO 8601 dateModified or lastmod timestamps detected.'
      : 'No machine-readable publication or modification dates found in HTML.',
    why: 'Real-time AI search engines heavily prioritize fresh, recently updated content for topical queries.',
    referenceUrl: 'https://schema.org/dateModified',
  });

  // 5.15 RSS / Atom / JSON Syndication Feed
  const hasFeed = Boolean(
    activeFeedRes?.ok && (
      activeFeedRes.text.includes('<rss') ||
      activeFeedRes.text.includes('<feed') ||
      activeFeedRes.text.includes('"version"') ||
      activeFeedRes.text.includes('xmlns="http://www.w3.org/2005/Atom"')
    )
  );
  if (hasFeed) {
    seoChecks.push({
      id: 'rss-feed', name: 'Syndication Feeds (RSS / Atom / JSON)', layer: 'seo',
      status: 'pass', score: 2, maxScore: 2, impact: 'important',
      details: 'Active RSS/Atom/JSON syndication feed detected for continuous automated ingestion.',
      why: 'Continuous ingestion pipelines use RSS/Atom feeds to discover and index new articles within seconds of publication.',
      referenceUrl: 'https://cyber.harvard.edu/rss/rss.html',
    });
  } else {
    seoChecks.push({
      id: 'rss-feed', name: 'Syndication Feeds (RSS / Atom / JSON)', layer: 'seo',
      status: 'warning', score: 0, maxScore: 2, impact: 'important',
      details: 'No RSS or Atom syndication feed found at /feed.xml or /feed.json.',
      why: 'Without a feed, real-time AI aggregators must poll every page repeatedly rather than receiving instant update diffs.',
      recommendation: 'Publish an RSS or Atom feed at /feed.xml.',
      fixSnippet: { language: 'xml', filename: 'public/feed.xml', code: `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${domain}</title>\n    <link>${origin}</link>\n    <description>REPLACE: what this feed actually syndicates</description>\n    <!-- Add <item> entries only for URLs this site already publishes. -->\n  </channel>\n</rss>` },
      referenceUrl: 'https://cyber.harvard.edu/rss/rss.html',
    });
  }

  // 5.16 HTML5 Doctype & Standards Mode
  const hasDoctype = Boolean(homepageHtml.match(/<!doctype\s+html/i));
  seoChecks.push({
    id: 'web-doctype', name: 'HTML5 Standards Mode (<!doctype html>)', layer: 'seo',
    status: hasDoctype ? 'pass' : 'fail',
    score: hasDoctype ? 1 : 0, maxScore: 1, impact: 'important',
    details: hasDoctype
      ? '<!doctype html> declared on first line, ensuring modern standards rendering mode.'
      : 'Missing <!doctype html> declaration; browsers and headless agents may enter quirks mode.',
    why: 'Without standard doctype declaration, rendering engines enter quirks mode, causing CSS layout failures and unpredictable headless DOM parsing.',
    referenceUrl: 'https://html.spec.whatwg.org/multipage/syntax.html#the-doctype',
  });

  // 5.17 Mobile Viewport Meta Tag
  const hasViewport = Boolean(homepageHtml.match(/<meta[^>]+name=["']viewport["'][^>]+content=["'][^"']*width=device-width[^"']*["']/i));
  seoChecks.push({
    id: 'web-viewport', name: 'Responsive Mobile Viewport', layer: 'seo',
    status: hasViewport ? 'pass' : 'warning',
    score: hasViewport ? 1 : 0, maxScore: 1, impact: 'important',
    details: hasViewport
      ? 'Valid responsive viewport declared with width=device-width.'
      : 'Missing or non-standard viewport meta tag; mobile browsers may render at desktop scale.',
    why: 'Mobile crawlers and multimodal vision agents require responsive viewport declarations to render content accurately for inspection.',
    referenceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Viewport_meta_tag',
  });

  // 5.18 Heading Hierarchy Integrity
  const hasH1 = Boolean(homepageHtml.match(/<h1\b[^>]*>/i));
  const hasH3 = Boolean(homepageHtml.match(/<h3\b[^>]*>/i));
  const hasH2 = Boolean(homepageHtml.match(/<h2\b[^>]*>/i));
  const headingHierarchyValid = hasH1 && (!hasH3 || hasH2);
  seoChecks.push({
    id: 'web-heading-hierarchy', name: 'Heading Hierarchy Integrity (H1 -> H2 -> H3)', layer: 'seo',
    status: headingHierarchyValid ? 'pass' : 'warning',
    score: headingHierarchyValid ? 1 : 0, maxScore: 1, impact: 'important',
    details: headingHierarchyValid
      ? (hasH1 ? 'Semantic heading outline begins with <h1> and maintains logical level nesting.' : 'No heading tags present.')
      : 'Heading levels skip hierarchy (e.g. <h3> without preceding <h2>, or missing primary <h1>).',
    why: 'Screen readers, search crawlers, and LLM text chunkers construct document outlines from nested headings; skipping levels confuses hierarchical context.',
    referenceUrl: 'https://www.w3.org/WAI/tutorials/page-structure/headings/',
  });

  // 5.19 Color Scheme & Contrast Support
  const hasColorScheme = Boolean(
    homepageHtml.match(/<meta[^>]+name=["']color-scheme["']/i) ||
    homepageHtml.match(/prefers-color-scheme/i) ||
    homepageHtml.match(/class=["'][^"']*(?:dark|theme-)[^"']*["']/i)
  );
  seoChecks.push({
    id: 'web-color-scheme', name: 'Theme & Contrast Adaptability (color-scheme)', layer: 'seo',
    status: hasColorScheme ? 'pass' : 'warning',
    score: hasColorScheme ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasColorScheme
      ? 'Color scheme or dark/light theme signals detected for background paint and contrast adaptation.'
      : 'No color-scheme meta tag or media query signals detected.',
    why: 'Declaring color-scheme prevents flash-of-white in dark mode and assists vision models and accessibility engines in evaluating high-contrast palettes.',
    referenceUrl: 'https://web.dev/articles/color-scheme',
  });

  // 5.20 Form Labels & ARIA Landmarks
  const hasInputs = Boolean(homepageHtml.match(/<input\b|<textarea\b|<select\b/i));
  const hasLabels = Boolean(homepageHtml.match(/<label\b|aria-label=|aria-labelledby=/i));
  const hasLandmarks = Boolean(homepageHtml.match(/<header\b|<nav\b|<main\b|<footer\b|<aside\b|role=["']main["']/i));
  const accessibilityPass = (!hasInputs || hasLabels) && hasLandmarks;
  seoChecks.push({
    id: 'web-a11y-landmarks', name: 'Semantic Landmarks & Form Accessibility (WCAG 2.2)', layer: 'seo',
    status: accessibilityPass ? 'pass' : 'warning',
    score: accessibilityPass ? 1 : 0, maxScore: 1, impact: 'important',
    details: accessibilityPass
      ? 'Semantic HTML landmarks (<main>, <header>, <nav>, <footer>) and accessible form controls detected.'
      : 'Missing semantic landmark regions (<main>, <header>) or unlabelled interactive form inputs.',
    why: 'Screen readers and browser automation agents (Playwright, Puppeteer, Claude Computer Use) navigate via ARIA landmarks and accessible control names.',
    referenceUrl: 'https://www.w3.org/TR/WCAG22/',
  });

  // 5.21 Privacy Policy & Compliance Notice
  const hasPrivacy = Boolean(
    homepageHtml.match(/href=["'][^"']*(?:privacy|privacy-policy|terms)["']/i) ||
    secHeaders?.get('link')?.includes('privacy')
  );
  seoChecks.push({
    id: 'web-privacy-policy', name: 'Privacy Policy & Transparency Link', layer: 'seo',
    status: hasPrivacy ? 'pass' : 'warning',
    score: hasPrivacy ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasPrivacy
      ? 'Privacy policy link detected on landing page.'
      : 'No link to a privacy policy found on the landing page.',
    why: 'Search engines, app stores, and enterprise AI procurement agents require explicit privacy disclosures for trust verification.',
    referenceUrl: 'https://gdpr.eu/privacy-notice/',
  });

  // 5.22 GEO Content Citability (Q&A, Definitions, Quantitative Stats, Citations)
  const visibleText = homepageHtml
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  const hasQaSignals = Boolean(
    /<details\b/i.test(homepageHtml) ||
    /FAQPage/i.test(homepageHtml) ||
    /(?:^|\b)(?:what|why|how|when|which)\b[^.?]{5,80}\?/i.test(visibleText)
  );
  const hasDefinitions = Boolean(
    /<dfn\b/i.test(homepageHtml) ||
    /\b[A-Z][a-zA-Z0-9\s-]{2,30}\s+(?:is a|is an|refers to|is defined as)\b/.test(visibleText)
  );
  const hasQuantitativeStats = Boolean(
    /<table\b/i.test(homepageHtml) ||
    /\b\d+(?:\.\d+)?%|\$\d[\d,.]*|\b\d+x\b|\b\d{1,3}(?:,\d{3})+\b/.test(visibleText)
  );
  const externalCitationMatches = homepageHtml.match(/<a[^>]+href=["']https?:\/\/(?![^"']*?(?:twitter\.com|x\.com|linkedin\.com|github\.com|instagram\.com|youtube\.com|facebook\.com))[^"']+["']/gi) || [];
  const hasOutboundCitations = Boolean(
    /<cite\b|<blockquote\b/i.test(homepageHtml) ||
    externalCitationMatches.some((tag) => !tag.toLowerCase().includes(domain.toLowerCase()))
  );
  const citabilitySignals = [
    hasQaSignals && 'Q&A/FAQ',
    hasDefinitions && 'definitions',
    hasQuantitativeStats && 'quantitative stats',
    hasOutboundCitations && 'outbound citations',
  ].filter(Boolean) as string[];

  seoChecks.push({
    id: 'geo-citability', name: 'GEO Content Citability (FAQ, Stats, Definitions & Citations)', layer: 'seo',
    status: citabilitySignals.length >= 2 ? 'pass' : 'warning',
    score: citabilitySignals.length >= 3 ? 2 : citabilitySignals.length >= 1 ? 1 : 0,
    maxScore: 2, impact: 'important',
    details: citabilitySignals.length > 0
      ? `Detected ${citabilitySignals.length}/4 LLM citability signals: ${citabilitySignals.join(', ')}.`
      : 'No strong Q&A, definitional statements, quantitative data, or outbound citations found in initial HTML.',
    why: 'Generative engines disproportionately extract & cite pages containing direct definitions, measurable figures, FAQ blocks, and source references.',
    recommendation: citabilitySignals.length >= 3
      ? undefined
      : 'Include concise definitional leads ("X is ..."), quantitative data points, Q&A headings, or outbound reference links.',
  });

  // 5.23 Responsive Images (srcset / picture)
  const hasResponsiveImgs = Boolean(/<picture\b|\bsrcset=/i.test(homepageHtml));
  seoChecks.push({
    id: 'seo-responsive-images', name: 'Responsive Images (srcset / picture)', layer: 'seo',
    status: !hasImgTags ? 'na' : hasResponsiveImgs ? 'pass' : 'warning',
    score: !hasImgTags ? 0 : hasResponsiveImgs ? 1 : 0,
    maxScore: !hasImgTags ? 0 : 1,
    impact: 'recommended',
    details: !hasImgTags
      ? 'No <img> elements detected on homepage.'
      : hasResponsiveImgs
        ? 'Responsive image attributes (srcset or <picture>) detected.'
        : 'Images found without responsive srcset or <picture> descriptors.',
    why: 'Responsive image descriptors avoid oversized downloads on mobile and help multimodal crawlers pick appropriately scaled visuals.',
  });

  // 5.24 International Alternates (hreflang) & Web App Manifest
  const hasHreflang = Boolean(/<link[^>]+rel=["']alternate["'][^>]+hreflang=["'][^"']+["']/i.test(homepageHtml));
  seoChecks.push({
    id: 'seo-hreflang', name: 'International Alternates (hreflang)', layer: 'seo',
    status: hasHreflang ? 'pass' : 'na',
    score: hasHreflang ? 1 : 0,
    maxScore: hasHreflang ? 1 : 0,
    impact: 'optional',
    details: hasHreflang
      ? 'hreflang alternate locale links declared in document <head>.'
      : 'No hreflang tags detected (applicable to multi-language / multi-region sites).',
    why: 'Helps search and answer engines serve the correct regional or language variant.',
  });

  const hasWebManifest = Boolean(/<link[^>]+rel=["']manifest["'][^>]+href=/i.test(homepageHtml));
  seoChecks.push({
    id: 'web-manifest', name: 'Web App Manifest (manifest.json)', layer: 'seo',
    status: hasWebManifest ? 'pass' : 'na',
    score: hasWebManifest ? 1 : 0,
    maxScore: hasWebManifest ? 1 : 0,
    impact: 'optional',
    details: hasWebManifest
      ? 'Web App Manifest (<link rel="manifest">) linked in HTML.'
      : 'No <link rel="manifest"> declared (optional PWA / app identity metadata).',
    why: 'Provides canonical app name, icons, and display metadata across browsers and OS surfaces.',
  });

  // ──────────────────────────────────────────────────────────────────────────
  // LAYER 6: Micropayments & Machine Commerce (3 checks)
  // ──────────────────────────────────────────────────────────────────────────
  const paymentsChecks: CheckResult[] = [];

  // 6.1 Agent Micropayments (x402 / MPP)
  const has402Header = Boolean(
    secHeaders?.get('www-authenticate')?.includes('L402') ||
    secHeaders?.get('www-authenticate')?.includes('LSAT') ||
    secHeaders?.get('x-payment') ||
    homepageHtml.includes('x402') ||
    homepageHtml.includes('lightning:')
  );
  if (has402Header) {
    paymentsChecks.push({
      id: 'agent-payments', name: 'Agent Micropayments (x402 / L402)', layer: 'payments',
      status: 'pass', score: 3, maxScore: 3, impact: 'optional',
      details: 'Autonomous micropayment headers detected (L402 / HTTP 402 macaroons).',
      why: 'Allows AI agents to pay per-query or per-API-call autonomously using cryptographic Lightning Network invoices without human subscription cards.',
      referenceUrl: 'https://l402.org',
    });
  } else {
    paymentsChecks.push({
      id: 'agent-payments', name: 'Agent Micropayments (x402 / L402)', layer: 'payments',
      status: 'na', score: 0, maxScore: 0, impact: 'optional',
      details: 'No autonomous micropayment headers (L402 / HTTP 402) detected. (Optional: applicable to paid APIs and monetization paywalls).',
      why: 'Machine-to-machine commerce protocols allow agents to access paid premium resources programmatically without credit cards.',
      recommendation: 'Implement L402 or x402 headers if you plan to monetize agent API calls or premium content.',
      referenceUrl: 'https://l402.org',
    });
  }

  // 6.2 WebLN / Lightning Wallet Discovery
  const hasWebLn = Boolean(homepageHtml.includes('webln') || homepageHtml.includes('lightning:'));
  paymentsChecks.push({
    id: 'payments-webln', name: 'WebLN / Lightning Wallet Discovery', layer: 'payments',
    status: hasWebLn ? 'pass' : 'na',
    score: hasWebLn ? 1 : 0, maxScore: hasWebLn ? 1 : 0, impact: 'optional',
    details: hasWebLn
      ? 'WebLN or Lightning address metadata detected in DOM.'
      : 'No WebLN or Lightning payment tags detected. (Optional: relevant for Web3 / Lightning web apps).',
    why: 'WebLN allows browser-based autonomous agents to trigger micro-transactions with zero friction.',
    referenceUrl: 'https://webln.guide',
  });

  // 6.3 Machine Terms of Service
  const hasTerms = Boolean(termsRes?.ok || homepageHtml.includes('terms-of-use.md') || homepageHtml.includes('ai-terms'));
  paymentsChecks.push({
    id: 'payments-terms', name: 'AI Terms of Service (terms-of-use.md)', layer: 'payments',
    status: hasTerms ? 'pass' : 'warning',
    score: hasTerms ? 1 : 0, maxScore: 1, impact: 'recommended',
    details: hasTerms
      ? 'Machine-readable terms of use detected (/terms-of-use.md).'
      : 'No machine-readable terms of use found at /terms-of-use.md.',
    why: 'Defines commercial usage terms, rate limits, and liability boundaries for autonomous agent transactions.',
    recommendation: 'Add /terms-of-use.md to establish clear machine terms for automated agents.',
  });

  // 6.4 Agentic Commerce Protocols (AP2 / UCP)
  const hasUcp = Boolean(
    ucpRes?.ok ||
    homepageHtml.includes('universal-commerce') ||
    secHeaders?.get('link')?.includes('ucp')
  );
  const hasAp2 = Boolean(
    homepageHtml.includes('agent-payments-protocol') ||
    homepageHtml.includes('ap2') ||
    secHeaders?.get('www-authenticate')?.includes('AP2')
  );
  paymentsChecks.push({
    id: 'commerce-protocols', name: 'Agentic Commerce Protocols (AP2 / UCP)', layer: 'payments',
    status: (hasUcp || hasAp2) ? 'pass' : 'na',
    score: (hasUcp || hasAp2) ? 1 : 0,
    maxScore: (hasUcp || hasAp2) ? 1 : 0,
    impact: 'optional',
    details: (hasUcp || hasAp2)
      ? `Agentic commerce protocol support detected (${[hasUcp && 'UCP', hasAp2 && 'AP2'].filter(Boolean).join(', ')}).`
      : 'No AP2 or Universal Commerce Protocol (/.well-known/ucp) endpoints detected (optional for commerce platforms).',
    why: 'AP2 and UCP allow shopping and procurement agents to inspect catalogs and execute checkout flows cleanly.',
  });

  // ──────────────────────────────────────────────────────────────────────────
  // SCORE AGGREGATION & BADGES
  // ──────────────────────────────────────────────────────────────────────────
  const discoveryScore = scoreLayer(discoveryChecks);
  const accessScore    = scoreLayer(accessChecks);
  const usabilityScore = scoreLayer(usabilityChecks);
  const securityScore  = scoreLayer(securityChecks);
  const seoScore       = scoreLayer(seoChecks);
  const paymentsScore  = scoreLayer(paymentsChecks);

  const allChecks = discoveryChecks.concat(accessChecks, usabilityChecks, securityChecks, seoChecks, paymentsChecks);
  const totalRawScore = allChecks.reduce((a, c) => a + c.score, 0);
  const totalBaselineMax = allChecks.reduce((a, c) => {
    if (c.status === 'na' || c.impact === 'optional') return a;
    return a + c.maxScore;
  }, 0);

  const score = Math.min(100, Math.max(0, Math.round((totalRawScore / Math.max(1, totalBaselineMax)) * 100)));

  let grade: 'A+' | 'A' | 'B' | 'C' | 'D' | 'F';
  if (score >= 95) grade = 'A+';
  else if (score >= 85) grade = 'A';
  else if (score >= 70) grade = 'B';
  else if (score >= 55) grade = 'C';
  else if (score >= 40) grade = 'D';
  else grade = 'F';

  let summary = '';
  if (score >= 90) {
    summary = `${domain} shows top-tier agentic readiness with working MCP tooling, structured JSON-LD entity graphs, llms.txt catalogs, and keyless open discovery.`;
  } else if (score >= 75) {
    summary = `${domain} is well-positioned for AI answer engines and search crawlers, with strong metadata fundamentals and modern HTTPS security, but could improve MCP endpoint exposure and markdown content negotiation.`;
  } else if (score >= 50) {
    const missing: string[] = [];
    if (!activeLlmsRes?.ok || !activeLlmsRes.text || activeLlmsRes.text.length <= 50) missing.push('llms.txt');
    if (!ardRes?.ok) missing.push('ard.json');
    if (!mcpOk) missing.push('MCP servers');
    if (!robotsRes?.ok || /User-agent:\s*GPTBot[\s\S]*?Disallow:\s*\/\s*$/im.test(robotsRes.text)) missing.push('explicit AI crawler policy directives');
    summary = missing.length > 0
      ? `${domain} has baseline SEO and HTTPS in place, but is missing ${missing.join(', ')}.`
      : `${domain} has baseline SEO, HTTPS, and core AI discovery files in place, with room to improve coverage and scoring depth.`;
  } else {
    summary = `${domain} has wide gaps in machine discoverability and agentic standards. It lacks structured AI indexes, robots directives, and machine-readable API specifications.`;
  }

  const layers = [
    { id: 'discovery' as const, name: 'Discovery', description: 'Standardized entry points, robots.txt AI rules, llms.txt, ARD catalogs, sitemaps, and feeds', ...discoveryScore, checks: discoveryChecks },
    { id: 'access' as const, name: 'Access', description: 'Reliable content delivery, Markdown content negotiation, readable text extraction, and server retry advice', ...accessScore, checks: accessChecks },
    { id: 'usability' as const, name: 'Usability & Interaction', description: 'Interactive browser control names, accessible form fields, and programmatic API contracts (MCP, OpenAPI, A2A)', ...usabilityScore, checks: usabilityChecks },
    { id: 'security' as const, name: 'Security & Authorization', description: 'Verified TLS transport, HSTS, CSP policies, RFC 9116 security.txt, and OAuth authorization metadata', ...securityScore, checks: securityChecks },
    { id: 'seo' as const, name: 'Content & Structured Data', description: 'Document identity, HTML5 markup, canonical links, and expanded Schema.org JSON-LD entity graphs', ...seoScore, checks: seoChecks },
    { id: 'payments' as const, name: 'Commerce', description: 'Machine-assisted commerce, typed product offer schemas, x402 payment headers, and machine terms of service', ...paymentsScore, checks: paymentsChecks },
  ];

  const badges = {
    mcpServer: mcpOk,
    llmsTxt: Boolean(activeLlmsRes?.ok && activeLlmsRes.text && activeLlmsRes.text.length > 50),
    ardCatalog: Boolean(ardRes?.ok),
    apiCatalog: Boolean(apiCatalogRes?.ok),
    markdownTwins: Boolean(mdTwinRes?.ok),
    openapiSpec: Boolean(activeOpenApiRes),
    aiBotFriendly: Boolean(robotsRes?.ok && !/User-agent:\s*GPTBot[\s\S]*?Disallow:\s*\/\s*$/im.test(robotsRes.text)),
    httpsSecure: isHttps && hasHsts,
    structuredData: hasJsonLd,
    authorEeat: hasEeat,
    robotsMetaAi: !isNoIndex && !isNoSnippet && (hasMaxSnippet || hasMaxImage),
    jsRenderingSelfSufficient: textContentLength > 300 || looksLikeStaticShortPage,
    xmlOrJsonSitemap: Boolean(activeSitemapRes?.ok || sitemapJsonRes?.ok),
    schemaEntityGraph: hasGraphLinking,
    openapiExamplesReady: Boolean(activeOpenApiRes && /"example":|"examples":/i.test(activeOpenApiRes.text)),
    micropaymentsSupported: has402Header || hasWebLn,
  };

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN-LEVEL STRATEGIC CATEGORY SCORES (0-100)
  // SEO, AEO (Answer Engine), GEO (Generative Engine), Agentic, Performance, Security
  // ──────────────────────────────────────────────────────────────────────────
  function calcScore(ids: string[]): number {
    const matched = allChecks.filter(c => ids.includes(c.id));
    if (matched.length === 0) return 0;
    const earned = matched.reduce((a, c) => a + c.score, 0);
    const max = matched.reduce((a, c) => (c.status === 'na' || c.impact === 'optional' ? a : a + c.maxScore), 0);
    const effective = Math.max(1, max);
    return Math.min(100, Math.round((earned / effective) * 100));
  }

  const categoryScores = {
    // Traditional Web & Technical SEO
    seo: calcScore([
      'title-tag', 'meta-description', 'canonical', 'html-lang', 'sitemap-xml',
      'web-doctype', 'web-viewport', 'web-heading-hierarchy', 'favicon-branding', 'og-tags', 'twitter-cards',
      'web-a11y-landmarks', 'web-color-scheme', 'seo-responsive-images', 'seo-hreflang', 'web-manifest'
    ]),
    // AEO: Answer Engine Optimization (Perplexity, SearchGPT, Gemini, ChatGPT web search)
    aeo: calcScore([
      'robots-ai-policy', 'robots-selective-ai-policy', 'robots-meta-ai', 'bot-ua-access',
      'seo-answer-first', 'seo-freshness', 'seo-multimodal', 'access-js-hydration', 'geo-citability'
    ]),
    // GEO: Generative Engine Optimization & Entity Knowledge Graphs (Google AI Overviews, Claude, OpenAI)
    geo: calcScore([
      'json-ld', 'seo-schema-graph', 'seo-rich-schemas', 'seo-author-eeat',
      'rss-feed', 'security-c2pa', 'tdmrep', 'llms-txt', 'llms-full', 'geo-citability'
    ]),
    // Agentic Readiness & Tool Usability (Autonomous agents, MCP, A2A, Tool calling)
    agentic: calcScore([
      'mcp-server-live', 'mcp-schema-handshake', 'mcp-server-card', 'agent-skills',
      'openapi-spec', 'openapi-examples', 'auth-guide',
      'markdown-negotiation', 'markdown-twins', 'agents-txt', 'agents-json', 'agent-card',
      'ard-catalog', 'api-catalog-rfc9727', 'rate-limit-headers', 'api-dry-run',
      'agent-payments', 'commerce-protocols', 'payments-terms',
      'oauth-agent-discovery', 'oidc-discovery'
    ]),
    // Performance & Machine Ingestion Speed
    performance: calcScore([
      'access-compression', 'access-cache-control', 'access-boilerplate-ratio', 'access-js-hydration', 'rate-limit-headers'
    ]),
    // Security & Transport Integrity
    security: calcScore([
      'https-tls', 'hsts', 'csp', 'xcto', 'frame-protection', 'referrer-policy',
      'permissions-policy', 'security-txt', 'security-signatures', 'security-ai-disclosure', 'web-privacy-policy'
    ]),
  };

  const telemetry = {
    ttfbMs: homepageRes?.elapsedMs ?? mdAcceptRes?.elapsedMs ?? 0,
    htmlSizeKb: Math.round((Buffer.byteLength(homepageHtml, 'utf8') / 1024) * 10) / 10,
    compression: encoding || null,
    cacheControl: cacheControlHeader || null,
    httpStatus: homepageRes?.status ?? mdAcceptRes?.status ?? null,
  };

  return {
    url,
    domain,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    score,
    grade,
    summary,
    telemetry,
    botPolicy,
    categoryScores,
    layers,
    badges,
  };
}
