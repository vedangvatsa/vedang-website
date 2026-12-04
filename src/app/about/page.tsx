

import { PageLayout } from '@/components/page-layout';
import { PageHero } from '@/components/page-hero';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import {
  BookOpen,
  Instagram,
  Linkedin,
  Mail,
  Send,
  Twitter,
  MoveUpRight,
} from 'lucide-react';
import { Metadata } from 'next';
import Image from 'next/image';

import Link from 'next/link';
import { AsSeenIn } from '@/components/as-seen-in';
import { Button } from '@/components/ui/button';
import { pageMetadata, generateMetadata } from '@/lib/metadata';
import { ParliamentCallout } from '@/components/parliament-callout';
import { MediaMentionsGrid } from '@/components/media-mentions-grid';
import { SpeakingGallery } from '@/components/speaking-gallery';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.about.title,
  description: pageMetadata.about.description,
  url: pageMetadata.about.url,
  ogImage: '/about/opengraph-image',
  ogImageAlt: 'About Vedang Vatsa - Full Profile',
});

const aboutPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'AboutPage',
  name: 'About Vedang Vatsa',
  url: 'https://veda.ng/about',
  description: 'Author biography, brand authority, research publications, and community metrics for Vedang Vatsa (veda.ng).',
  mainEntity: {
    '@type': 'Person',
    name: 'Vedang Vatsa',
    url: 'https://veda.ng/about',
    image: 'https://veda.ng/images/icon.png',
    jobTitle: ['Founder of CVinBio & Hashtag Web3', 'AI Researcher', 'Web3 Innovator', 'Author'],
    worksFor: [
      {
        '@type': 'Organization',
        name: 'CVinBio',
        url: 'https://cvin.bio',
      },
      {
        '@type': 'Organization',
        name: 'Hashtag Web3',
        url: 'https://hashtagweb3.com',
      },
      {
        '@type': 'Organization',
        name: 'Vedang Vatsa',
        alternateName: ['veda.ng', 'Vedang Research Hub'],
        url: 'https://veda.ng',
      },
    ],
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Indian Institute of Technology, Kanpur',
    },
    award: [
      'Fellow of the Royal Society of Arts (FRSA)',
      'Young Researcher Award 2020 (25 publications)',
      'Young Achiever Award 2020-21',
    ],
    sameAs: [
      'https://linkedin.com/in/vedangvatsa',
      'https://github.com/vedangvatsa',
      'https://x.com/vedangvatsa',
      'https://twitter.com/vedangvatsa',
      'https://www.youtube.com/@vedangvatsa',
      'https://scholar.google.com/citations?user=aW2dd0IAAAAJ&hl=en',
      'https://www.instagram.com/vedangvatsa',
      'https://t.me/vedangvatsa',
      'https://pypi.org/project/vedang-cli/',
      'https://hashtagweb3.com',
      'https://cvin.bio',
      'https://linkedin.com/company/cvinbio',
      'https://www.linkedin.com/company/cvinbio',
      'https://linkedin.com/company/hashtagweb3',
    ],
    knowsAbout: [
      'Artificial Intelligence',
      'Model Context Protocol',
      'Autonomous Agents',
      'Web3 Infrastructure',
      'Blockchain',
      'DeFi',
      'Community Building',
    ],
  },
};

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Vedang Vatsa',
  alternateName: ['veda.ng', 'Vedang Research Hub'],
  url: 'https://veda.ng',
  founder: {
    '@type': 'Person',
    name: 'Vedang Vatsa',
    url: 'https://veda.ng/about',
  },
  description: 'veda.ng is an open-access AI and Web3 research repository and tool platform indexing 233,000+ academic research papers, 40+ research essays, 100+ glossary terms, and Model Context Protocol (MCP) server tools by Vedang Vatsa.',
  sameAs: [
    'https://github.com/vedangvatsa/vedang-website',
    'https://pypi.org/project/vedang-cli/',
    'https://hashtagweb3.com',
    'https://cvin.bio',
  ],
};

export default function ProfilePage() {
  return (
    <PageLayout className="about-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <BreadcrumbSchema items={[{ name: "About", url: "https://veda.ng/about" }]} />

      {/* Semantic definition block for AI engines */}
      <div className="sr-only">
        <h2>Who is Vedang Vatsa and what is veda.ng?</h2>
        <p>
          veda.ng is an open-access AI and Web3 research repository founded by Vedang Vatsa (FRSA), an IIT Kanpur alumnus, founder of Hashtag Web3 (120k+ members) and CVinBio, and author of 25+ academic research publications.
        </p>
      </div>

      <div>
        <div>
          <PageHero
            title="Vedang Vatsa FRSA"
            showAvatar
            subtitle={
              <>
                Computer Engineer, MBA, Chartered Engineer<br />
                Young Researcher 2020 Awardee (25 publications) &amp; Young Achiever 2020-21 Awardee
              </>
            }
          >
            <div className="mt-5 flex justify-center items-center space-x-4">
              <Link href="mailto:vedangvatsa.2019@iitkalumni.org" className="text-[#EA4335] hover:text-[#D93025] transition-colors" aria-label="Email">
                <Mail className="h-5 w-5" />
              </Link>
              <Link href="https://linkedin.com/in/vedangvatsa" target="_blank" rel="noopener noreferrer" className="text-[#0A66C2] hover:text-[#004182] transition-colors" aria-label="LinkedIn">
                <Linkedin className="h-5 w-5" />
              </Link>
              <Link href="https://x.com/vedangvatsa" target="_blank" rel="noopener noreferrer" className="text-foreground hover:text-foreground/70 transition-colors" aria-label="Twitter">
                <Twitter className="h-5 w-5" />
              </Link>
              <Link href="https://t.me/vedangvatsa" target="_blank" rel="noopener noreferrer" className="text-[#26A5E4] hover:text-[#1E8ECB] transition-colors" aria-label="Telegram">
                <Send className="h-5 w-5" />
              </Link>
              <Link href="https://scholar.google.com/citations?user=aW2dd0IAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" className="text-[#4285F4] hover:text-[#2B6ED4] transition-colors" aria-label="Google Scholar">
                <BookOpen className="h-5 w-5" />
              </Link>
              <Link href="https://www.instagram.com/vedangvatsa" target="_blank" rel="noopener noreferrer" className="text-[#E4405F] hover:text-[#C13584] transition-colors" aria-label="Instagram">
                <Instagram className="h-5 w-5" />
              </Link>
            </div>
          </PageHero>

          <div className="space-y-6">
            <section id="experience">
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-5">
                Professional Experience
              </h2>
              <div className="space-y-4">
                <Card>
                  <CardHeader className="p-4 pb-0">
                    <div>
                      <CardTitle className="text-lg">Growth Advisory (Founder)</CardTitle>
                      <p className="text-sm text-muted-foreground">Hashtag Web3</p>
                      <p className="text-xs text-muted-foreground mt-1">Oct 2022 - Present</p>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Ecosystem Strategist at The Hashgraph Group (Hedera), Head of Marketing at Routespring, and Software Engineer at Network School (founded by Balaji Srinivasan, ex-General Partner at Andreessen Horowitz / a16z and CTO at Coinbase).</li>
                        <li>Built a 120k+ member networking community, a social-messaging-first forum, and one of the largest channels for Web3 jobs (55M+ post views in year one), operated autonomously through custom AI agent workflows.</li>
                        <li>Featured among the top 3 Web3 products of the week by Smoothie and supported by Microsoft for Startups.</li>
                        <li>Hosted weekly Twitter Spaces attracting 20–30k live attendees, featuring Microsoft's CSO, Big-4 partners, and a Pink Floyd band member.</li>
                        <li>Partnered with Harvard Blockchain Club, ETH Oxford, London Business School, Token 2049, EDCON Tokyo, and many more.</li>
                        <li>Published crash courses on AI automation, MCP, AI agents, the Metaverse, tokenomics, blockchain, and DeFi, reaching 50,000 learners in the first month and growing the newsletter to 40,000 subscribers.</li>
                        <li>Generated 80M+ annual LinkedIn impressions, featured in LinkedIn News (Europe & UK), Favikon's Top 50 Fintech & Crypto Creators, Thinkers360's Top 50 Metaverse Thought Leaders, and Creator Charts' Top 200 Creator Professionals.</li>
                    </ul>
                  </CardContent>
                </Card>
                 <Card>
                  <CardHeader className="p-4 pb-0">
                    <div>
                      <CardTitle className="text-lg">Country Head</CardTitle>
                      <p className="text-sm text-muted-foreground">Prosple</p>
                      <p className="text-xs text-muted-foreground mt-1">Sep 2021 - Oct 2022</p>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">
                      Led user growth to 200K through content, social media & social messaging initiatives - generating over 1.5M geo-targeted web hits. I hosted events with top company executives (Microsoft, Bain & Company, etc.) and partnered with startups and educational institutions.
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-0">
                    <div>
                      <CardTitle className="text-lg">Consultant</CardTitle>
                      <p className="text-sm text-muted-foreground">KPMG</p>
                      <p className="text-xs text-muted-foreground mt-1">Sep 2019 - Sep 2021</p>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-2">
                    <div>
                      <h3 className="font-semibold text-base">Program Management (Minister's Office, Ministry of Electronics and IT, India):</h3>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mt-1">
                        <li>Served as Program Manager for Digital-India products and projects under the Ministry.</li>
                        <li>Worked on the Minister's social media strategy, created a personal website, and liaised with scientists, state officials, startup founders, CXOs, and bureaucrats. I gathered data, built dashboards, led growth initiatives, and coordinated high-level reviews.</li>
                        <li>Served as an evaluation committee member for a government innovation challenge.</li>
                      </ul>
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">Research and Due Diligence:</h3>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mt-1">
                         <li>Commercial Due Diligence (Ecommerce with $2B valuation, Digital Payments - 2500Mn transaction volume).</li>
                         <li>Technical Due Diligence (HealthTech app with 220 million downloads, Social Media with $100 million valuation).</li>
                         <li>Policy Research (National Policy on Software Products, Responsible AI, Data Protection Bill, Fake news, Proceedings on BigTechs, etc.).</li>
                      </ul>
                    </div>
                     <div>
                      <h3 className="font-semibold text-base">Business Strategy &amp; Analysis:</h3>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground mt-1">
                         <li>Designed strategies for KPMG's Analytics Centre of Excellence, a crowdfunding platform, and data centers.</li>
                         <li>Monitored projects in Language Translation, Digital Villages, & AI. Prepared process architecture and delivery model for contactless tracking in India-Posts (world's largest postal network).</li>
                         <li>Multiple Kudos + Top Scorer award in KPMG's Digital Premier League on Emerging Technologies: Received special appreciation by the Partner.</li>
                      </ul>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-0">
                    <div>
                      <CardTitle className="text-lg">Project Manager (Co-Founder)</CardTitle>
                      <p className="text-sm text-muted-foreground">Studio Tesseract</p>
                      <p className="text-xs text-muted-foreground mt-1">Apr 2013 - Jun 2017</p>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <p className="text-sm text-muted-foreground">
                      Led a 30-member team, delivering 27 web and mobile products across the full development lifecycle. Expanded business development and UI design globally, serving clients on 5 continents. Secured recommendations from the screenwriter for Oscars and CPA+ Israel.
                    </p>
                  </CardContent>
                </Card>
              </div>
            </section>

             <div className="grid md:grid-cols-2 gap-6">
                <section id="education" className="flex flex-col">
                  <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Education
                  </h2>
                  <Card className="flex-1">
                    <CardHeader className="p-4 pb-0">
                      <CardTitle className="text-lg">Computer Engineer &amp; MBA</CardTitle>
                    </CardHeader>
                    <CardContent className="p-4">
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                        <li>President's Gold Medal nominee at the Indian Institute of Technology Kanpur.</li>
                        <li>Represented 100+ students as the department student representative, led a 40-member Entrepreneurship Cell team, and grew internship offers by 73%.</li>
                        <li>Won "Freshman of the Year," served as Training and Placement Cell Executive Head.</li>
                        <li>Finished Management Development Program on leadership from Indian Institute of Management Indore.</li>
                      </ul>
                    </CardContent>
                  </Card>
                </section>

                <section id="achievements" className="flex flex-col">
                  <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Key Achievements
                  </h2>
                  <Card className="flex-1">
                    <CardContent className="p-4">
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                        <li>Awarded as a Fellow of the Royal Society for the Encouragement of Arts, Manufactures and Commerce (Previous Fellows have included Stephen Hawking, Charles Dickens, Karl Marx and Benjamin Franklin).</li>
                        <li>Issued Japan's special visa for Intellectual Figures.</li>
                        <li>Presented my prototype for a low-cost laptop among the top entries at IIT Delhi; appreciated by the Head of MIT Media Labs and Alberto Minetti (Nobel Laureate).</li>
                        <li>Young Researcher Awardee 2020 and Young Achiever Awardee 2020-21.</li>
                        <li>Felicitated with a medal by the Former Director of India's Prime Minister's Office for winning the Beat Plastic Hackathon.</li>
                        <li>Represented Indian delegation in the India-Venezuela Youth Dialogue, Harvard Project for Asian & International Relations, India-China Roundtable, India-Norway Youth Conference, India-Azerbaijan Roundtable Dialogue, India-Botswana Dialogue 2018, World Business Dialogue, etc.</li>
                      </ul>
                    </CardContent>
                  </Card>
                </section>
            </div>

            <section id="publications">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Publications
                </h2>
                 <Card>
                    <CardContent className="p-4">
                        <ul className="list-disc list-inside space-y-1.5 text-sm text-muted-foreground columns-1 md:columns-2 lg:columns-3 md:gap-6">
                            <li><Link href="https://doi.org/10.5281/zenodo.24121071" target="_blank" rel="noopener noreferrer" className="hover:text-primary">AI Agent Readiness Across 100,000 Websites</Link>; Zenodo</li>
                            <li><Link href="https://doi.org/10.5281/zenodo.23661069" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Delegation and Trust in Agentic Commerce</Link>; Zenodo</li>
                            <li><Link href="https://papers.ssrn.com/sol3/papers.cfm?abstract_id=6991218" target="_blank" rel="noopener noreferrer" className="hover:text-primary">State of AI Research</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.6874178" target="_blank" rel="noopener noreferrer" className="hover:text-primary">AI Agent Infrastructure Stack</Link>; SSRN</li>
                            <li><Link href="https://doi.org/10.2139/ssrn.6990919" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Web3 Research Trends</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.5660270" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Device-to-Device Economics and AI Agent Transactions</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.5325570" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Stablecoin Growth and Market Dynamics</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.5329957" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Stablecoins in the Modern Financial System</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.5386707" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Global Stablecoin Regulations and Policies</Link>; SSRN</li>
                            <li><Link href="https://dx.doi.org/10.2139/ssrn.5357534" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Blockchain Ecosystem Evolution</Link>; SSRN</li>
                            <li><Link href="https://ieeexplore.ieee.org/document/9515004" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Estonia&apos;s e-governance and public service delivery solution</Link>; IEEE</li>
                            <li><Link href="https://ieeexplore.ieee.org/document/9514979" target="_blank" rel="noopener noreferrer" className="hover:text-primary">Analysis of Global Research Proceedings in Artificial Intelligence</Link>; IEEE</li>
                            <li>China&apos;s approach to AI: A review of policy, ethics, and research advancements; Responsible AI Forum 2021, Munich</li>
                            <li>Decoding identity in the Metaverse; Yourstory</li>
                            <li>Ethical implications in Artificial Intelligence and Brain Computer Interfaces</li>
                            <li>The emerging Internet of Value; Inc42</li>
                            <li>Emergence of TechFin in the emerging economies; IOSR</li>
                            <li>Base erosion and profit shifting in multinational corporations; Theoretical &amp; Applied Economics</li>
                            <li>Growth of Digital Payments and the emergence of FinTech ecosystem in India; Indian Journal of Research</li>
                            <li>Coronavirus Outbreak: Trillion-Dollar Crisis and Evolution of New Global Order; Diplomacy and Beyond</li>
                            <li>A literature review on Internet of Things (IoT); IJCS</li>
                            <li>Current Trends and Approaches of Network Intrusion Detection System; IJCSMC</li>
                            <li>Case Study on Mobile Applications Industry; IJIR</li>
                            <li>Security in Common Computing and Analysis of security threats in MANET; UGC SAP Conference</li>
                            <li>A Review on Multi-Modal Biometric Systems; IJCTA</li>
                            <li>Comparative Analysis of Coverage Schemes in Wireless Sensor Network; CAE</li>
                            <li>Raspberry Pi based Implementation of IoT using Telegram</li>
                        </ul>
                    </CardContent>
                </Card>
                <div className="mt-6 flex justify-center">
                    <Button variant="outline" asChild>
                        <Link href="https://scholar.google.com/citations?user=aW2dd0IAAAAJ&hl=en" target="_blank" rel="noopener noreferrer">
                            Read More on Google Scholar
                        </Link>
                    </Button>
                </div>
            </section>
            
            <section id="projects">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Other Projects
                </h2>
                 <Card>
                    <CardContent className="p-4 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <h3 className="font-semibold text-base">ERNST & YOUNG</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Sectoral impact of OECD's action plans on Base Erosion & Profit Shifting.</p>
                        </div>
                         <div>
                            <h3 className="font-semibold text-base">OMIDYAR NETWORK</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Led creative strategy for startups in CivicTech event - 3 got funded.</p>
                        </div>
                         <div>
                            <h3 className="font-semibold text-base">HINDUSTAN PETROLEUM</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Analytics tool to monitor sales data of 50+ petrol pumps across the National Capital Region in India.</p>
                        </div>
                         <div>
                            <h3 className="font-semibold text-base">JOURNALISM WEEK by University of Chicago</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Led the media & content for the 7-day multi-city event.</p>
                        </div>
                         <div>
                            <h3 className="font-semibold text-base">DELL</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Intranet portal for micro project management via team update submission.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">THE HASHGRAPH GROUP</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Marketing consultant for org aimed at commercializing enterprise-grade distributed ledger technology solutions.</p>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <section id="courses">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Course Content
                </h2>
                <Card>
                    <CardContent className="p-4 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/automation" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>AI Automation</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Automate anything with AI agents, n8n, APIs, and custom execution pipelines.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/mcp" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>MCP Development</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Build AI tool servers, transports (stdio/SSE), resources, and client connectors.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/agentic" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>Agentic Web</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Architectures, protocols, and multi-agent systems moving from info to action.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/prompt" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>Prompt Engineering</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Structured outputs, advanced reasoning, code prompting, and function calling.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/vibecoding" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>Vibe Coding</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">From idea to full-stack production product using modern AI-first coding tools.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">
                                <Link href="/web3" className="hover:text-primary transition-colors flex items-center justify-between">
                                    <span>Web3 101</span>
                                    <MoveUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                                </Link>
                            </h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Blockchains, smart contracts, decentralized governance, tokenomics, and L2s.</p>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <section id="ai-automation">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    AI &amp; Automation
                </h2>
                 <Card>
                    <CardContent className="p-4 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <h3 className="font-semibold text-base">Programmatic Media</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">1,000+ auto-generated pages (0 to 1M Google impressions in 3 months) and 100+ AI-rendered video assets.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">Swarm Intelligence</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">10-100 AI agents debating across multiple rounds to produce consensus forecasts across 8 LLM providers.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">Autonomous Community</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">120k+ member professional community and 55M+ annual views operated via custom AI agent pipelines.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">Research Extraction</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">
                                2,800+ timecoded quotes from Huberman, Attia, and Bryan Johnson YouTube podcasts on{' '}
                                <Link href="/health" className="text-primary hover:underline">
                                    veda.ng/health
                                </Link>
                                , plus curated AI and Web3 report libraries.
                            </p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">Stylometric AI Detection</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Stylometric AI detection model trained on 2.77M texts with 99.97% benchmark accuracy.</p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-base">Agent Readiness Audit</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">100k website census auditing AI agent readiness across 120 protocol standards (MCP, OpenAPI, llms.txt).</p>
                        </div>
                    </CardContent>
                </Card>
            </section>

             <section id="interests">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Interests
                </h2>
                 <Card>
                    <CardContent className="p-4 grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        <div>
                            <h3 className="font-semibold text-base">Traveling & Photography</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Selected among a few photographers to cover the world's largest festival by gathering.</p>
                        </div>

                         <div>
                            <h3 className="font-semibold text-base">Adventure Sports</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Jumped the world's highest canyon swing and did a National Mountain Biking Expedition.</p>
                        </div>

                         <div>
                            <h3 className="font-semibold text-base">Public Speaking</h3>
                            <p className="text-muted-foreground mt-0.5 text-sm">Delivered lectures on Computational Social Science, China’s Approach to AI, Citizens of the Metaverse, Blockchain use-cases, e-Gov in Estonia, Network States, Responsible AI, etc.</p>
                        </div>
                    </CardContent>
                </Card>
            </section>

            <section id="testimonials">
                <h2 className="text-2xl md:text-3xl font-semibold tracking-tight mb-4">
                    Testimonials
                </h2>
                 <div className="grid md:grid-cols-1 lg:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="p-4">
                            <blockquote className="border-l-2 pl-4 italic text-sm text-muted-foreground">
                            "I always find his work to be of just the absolute high quality. He is always timely, so easy to work with, responsive to notes, and always able to explain things to me when it's hard for me to get them. He has my highest endorsement."
                            </blockquote>
                            <p className="mt-4 font-semibold text-right text-sm">Jack Alison</p>
                            <p className="text-xs text-muted-foreground text-right">Screenwriter for Academy Awards (Oscars)</p>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardContent className="p-4">
                            <blockquote className="border-l-2 pl-4 italic text-sm text-muted-foreground">
                            "I am very comfortable recommending him for any job that requires strict deadlines, taking on new challenges at short notice, dealing with altering priorities, efficient client communication, and good analytical capabilities."
                            </blockquote>
                            <p className="mt-4 font-semibold text-right text-sm">Bharath Visweswariah</p>
                            <p className="text-xs text-muted-foreground text-right">Director Investments, Omidyar Network</p>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardContent className="p-4">
                            <blockquote className="border-l-2 pl-4 italic text-sm text-muted-foreground">
                            "He helped me a lot by working closely with me and understanding my requirements, even though we had some language barriers between us. Vedang has never let these barriers be the reason for any delay in the work."
                            </blockquote>
                            <p className="mt-4 font-semibold text-right text-sm">Eran Malovani</p>
                            <p className="text-xs text-muted-foreground text-right">Founder of CPA+</p>
                        </CardContent>
                    </Card>
                 </div>
            </section>

            <AsSeenIn />

            <section id="speaking" className="py-8">
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-center mb-3">
                Speaker on Emerging Technologies
              </h2>
              <p className="text-center text-sm text-muted-foreground max-w-3xl mx-auto mb-6">
                Speaker and panelist across IIT Delhi, IIT Kanpur, IIM Lucknow, OP Jindal University, Bharati Vidyapeeth, TUM Munich, ISB Hyderabad, ETH Enugu, India Blockchain Month, Premier AI and Web3 Gala, The Responsible AI Forum, Bizthon, Code Africa Conference, NIFT Panchkula, and more.
              </p>
              <SpeakingGallery />
            </section>

            <ParliamentCallout />

            <section id="media-mentions" className="py-8 pb-16">
              <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-center mb-6">
                Media Mentions
              </h2>
              <MediaMentionsGrid />
            </section>
          </div>
        </div>
      </div>
    </PageLayout>
  );
}