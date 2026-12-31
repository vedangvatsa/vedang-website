

import Link from 'next/link';
import { AsSeenIn } from '@/components/as-seen-in';
import { Metadata } from 'next';
import { pageMetadata, generateMetadata } from '@/lib/metadata';
import { PageLayout } from '@/components/page-layout';
import { PageHero } from '@/components/page-hero';
import { CardGrid } from '@/components/card-grid';
import { recentPapers } from '@/components/recent-papers';
import { essays } from '@/lib/essays';
import { WebMCPRegister } from '@/components/webmcp-register';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.home.title,
  description: pageMetadata.home.description,
  url: pageMetadata.home.url,
  ogImage: '/opengraph-image',
  ogImageAlt: 'Vedang Vatsa - AI & Web3 Innovator, Community Founder',
});

const courses = [
  { title: 'Learn Web3', url: '/web3' },
  { title: 'Learn Agentic Web', url: '/agentic' },
  { title: 'Learn Prompt Engineering', url: '/prompt' },
  { title: 'Learn Vibe Coding', url: '/vibecoding' },
  { title: 'Learn MCP Development', url: '/mcp' },
  { title: 'Learn AI Automation', url: '/automation' },
];

const tools = [
  { title: 'LinkedIn Translator', url: '/lit' },
  { title: 'Swarm Prediction', url: '/swarm-prediction' },
  { title: 'AI Personalities', url: '/AIPersonality' },
  { title: 'Agentic Readiness Scanner', url: '/scan' },
  { title: 'Web3 & AI Glossary', url: '/glossary' },
  { title: 'NoSlop', url: '/noslop' },
  { title: 'Blink Reader', url: '/blink' },
  { title: 'Voice Reader', url: '/say' },
];

const libraries = [
  { title: '2027 Outlooks', url: '/2027' },
  { title: 'AI Reports Library', url: '/ailib' },
  { title: 'Web3 Reports Library', url: '/web3lib' },
  { title: 'Health Protocols', url: '/health' },
];


const homePageSchemas = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: 'Vedang Vatsa - AI & Web3 Thought Leader',
    url: 'https://veda.ng',
    description: 'Essays, free courses, and research on AI agents and Web3 by Vedang Vatsa, founder of Hashtag Web3 and Fellow of the Royal Society of Arts (FRSA).',
    inLanguage: 'en-US',
    isPartOf: { '@type': 'WebSite', name: 'Vedang Vatsa', url: 'https://veda.ng' },
    about: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
    mainEntity: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.text-4xl', 'h1'] },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Free AI & Web3 Courses by Vedang Vatsa',
    url: 'https://veda.ng',
    itemListElement: [
      { name: 'Vibe Coding 101', description: 'Build real apps with AI using Firebase Studio, Replit, Cursor, and Lovable.', url: 'https://veda.ng/vibecoding' },
      { name: 'Web3 101', description: 'Blockchain fundamentals, smart contracts, dApps, NFTs, DAOs, and DeFi.', url: 'https://veda.ng/web3' },
      { name: 'Prompt Engineering 101', description: 'Master prompt engineering fundamentals for LLMs and AI assistants.', url: 'https://veda.ng/prompt' },
      { name: 'The Agentic Web', description: 'Autonomous AI agents, MCP, A2A protocols, and agentic systems.', url: 'https://veda.ng/agentic' },
      { name: 'MCP Development 101', description: 'Build MCP servers to connect AI to databases, APIs, and any data source.', url: 'https://veda.ng/mcp' },
      { name: 'AI Automation 101', description: 'Automate workflows with APIs, MCP servers, AI agents, n8n, and no-code tools.', url: 'https://veda.ng/automation' },
    ].map((c, i) => ({
      '@type': 'Course',
      position: i + 1,
      ...c,
      provider: { '@type': 'Organization', name: 'Hashtag Web3' },
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', category: 'Free' },
    })),
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'veda.ng AI & Web3 Research Hub',
    provider: { '@type': 'Person', name: 'Vedang Vatsa', url: 'https://veda.ng' },
    serviceType: 'AI & Web3 Research and Advisory',
    description: 'Open research publications, AI agent interoperability tools, and executive advisory on autonomous systems and Web3 protocols.',
    url: 'https://veda.ng',
    isAccessibleForFree: true,
  },
];

export default function Home() {
  const recentEssays = essays.slice(0, 12).map(e => ({
    title: e.title,
    url: e.url,
    date: e.date,
  }));

  return (
    <PageLayout>
      {homePageSchemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <PageHero
        title="Vedang Vatsa FRSA"
        showAvatar
        subtitle={
          <>
            Founder: <Link href="https://hashtagweb3.com?utm_source=veda.ng&utm_medium=website&utm_campaign=homepage" className="underline hover:text-foreground">Hashtag Web3</Link> and <Link href="https://cvin.bio?utm_source=veda.ng&utm_medium=website&utm_campaign=homepage" className="underline hover:text-foreground">CVinBio</Link>
            <span className="mx-2 text-muted-foreground">|</span>
            <Link href="/about" className="text-primary hover:text-primary/80 transition-colors">Profile →</Link>
          </>
        }
      />

      <CardGrid
        id="papers"
        title="Recent Papers"
        items={recentPapers.map(p => ({ ...p, external: true }))}
        cta={{ label: 'More on Google Scholar', url: 'https://scholar.google.com/citations?user=aW2dd0IAAAAJ&hl=en', external: true }}
      />

      <CardGrid
        id="essays"
        title="Recent Essays"
        items={recentEssays}
        cta={{ label: 'View all essays', url: '/essays' }}
      />

      <AsSeenIn cta={{ label: 'Speaking Engagements & Media Mentions', url: '/media' }} />

      {/* Semantic server-rendered content for crawlers & AI agents (invisible in visual UI) */}
      <section className="sr-only" aria-label="About Vedang Vatsa and veda.ng">
        <h2>What is veda.ng?</h2>
        <p>
          veda.ng is the official personal website of Vedang Vatsa (FRSA), where he publishes original essays, research papers, and courses on artificial intelligence, autonomous agents, and Web3, alongside his professional profile, media quotes, and machine developer interfaces.
        </p>

        <h2>Essays, Research and Profile Overview</h2>
        <p>
          veda.ng is authored by Vedang Vatsa (FRSA), founder of Hashtag Web3 (120,000+ members) and CVinBio.
        </p>
        
        <h3>Artificial Intelligence, LLMs, and Autonomous Agent Systems</h3>
        <p>
          Explore in-depth technical essays on autonomous AI agents, Model Context Protocol (MCP), agent-to-agent negotiation, prompt engineering patterns, vibe coding, and AI governance frameworks.
        </p>
        
        <h3>Web3 Infrastructure and Decentralized Protocols</h3>
        <p>
          Comprehensive analysis of blockchain scalability, cryptographic primitives, smart contract design, decentralized finance mechanisms, and token engineering systems.
        </p>

        <h3>Vedang Developer Resources, APIs, and Machine Interfaces</h3>
        <p>
          Programmatic access is open and keyless. Integrate with our developer tools:
        </p>
        <ul>
          <li><Link href="/developers">Vedang Developer Resources & Documentation</Link></li>
          <li><Link href="/docs">Vedang API Documentation (/docs)</Link></li>
          <li><Link href="/openapi.json">Vedang OpenAPI Specification (/openapi.json)</Link></li>
          <li><Link href="/.well-known/mcp">Vedang MCP Server (Model Context Protocol over Streamable HTTP)</Link></li>
          <li><a href="https://pypi.org/project/vedang-cli/" rel="package sdk">Vedang Python SDK & CLI: vedang-cli on PyPI</a></li>
          <li><a href="https://www.npmjs.com/package/vedang" rel="package sdk">Vedang TypeScript & JavaScript SDK: vedang on NPM</a></li>
          <li><Link href="/auth.md">Vedang Authentication & Security Specification</Link></li>
          <li><Link href="/developers#webhooks">Vedang Webhooks & Event Streaming</Link></li>
          <li><Link href="/api">Vedang Public REST API Directory (/api)</Link></li>
          <li><Link href="/api/v1/reports/search">Vedang Public REST API v1 (Search 233k+ papers)</Link></li>
          <li><Link href="/api/v1/essays">Vedang Essays Catalog REST API</Link></li>
          <li><Link href="/api/v1/glossary">Vedang Glossary REST API</Link></li>
          <li><Link href="/llms.txt">Vedang LLMs Structured Content Index</Link></li>
        </ul>

        {/* WebMCP In-Page Tools (W3C Draft Standard) */}
        <WebMCPRegister />
        <form
          {...({
            toolname: 'search_reports',
            tooldescription: 'Search 233,000+ indexed academic papers in AI and Web3 on veda.ng',
          } as Record<string, string>)}
          action="/api/v1/reports/search"
          method="GET"
        >
          <input name="q" placeholder="Keywords" aria-label="Search academic papers by keywords" />
          <button type="submit">Search Papers</button>
        </form>
        <form
          {...({
            toolname: 'search_essays',
            tooldescription: 'Search 50+ long-form research essays by keyword or tag on veda.ng',
          } as Record<string, string>)}
          action="/api/v1/essays"
          method="GET"
        >
          <input name="tag" placeholder="Topic Tag" aria-label="Search essays by topic tag" />
          <button type="submit">Search Essays</button>
        </form>
      </section>

      <CardGrid
        id="courses"
        title="Courses"
        items={courses}
      />

      <CardGrid
        id="tools"
        title="Tools"
        items={tools}
      />

      <CardGrid
        id="libraries"
        title="Libraries"
        items={libraries}
      />
    </PageLayout>
  );
}
