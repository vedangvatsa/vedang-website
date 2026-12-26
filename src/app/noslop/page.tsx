import { Metadata } from 'next';
import { readFile } from 'fs/promises';
import path from 'path';
import { PageLayout } from '@/components/page-layout';
import { AuthorByline } from '@/components/author-byline';
import { BreadcrumbSchema } from '@/components/breadcrumb-schema';
import { Button } from '@/components/ui/button';
import { CopyButton } from './copy-button';
import { CommandBlock } from './command-block';

export const metadata: Metadata = {
  title: 'NoSlop',
  description: 'NoSlop: a plain rulebook to stop AI slop in prose, product UI, and code. Copy it straight into CLAUDE.md, Cursor, or any agent prompt.',
  alternates: { canonical: '/noslop' },
  openGraph: {
    title: 'NoSlop',
    description: 'NoSlop: a plain rulebook to stop AI slop in prose, product UI, and code. Copy it straight into CLAUDE.md, Cursor, or any agent prompt.',
    url: '/noslop',
    type: 'website',
    images: [
      {
        url: '/noslop/opengraph-image',
        width: 1200,
        height: 630,
        alt: 'NoSlop: standing agent law against AI slop',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NoSlop',
    description: 'NoSlop: a plain rulebook to stop AI slop in prose, product UI, and code. Copy it straight into CLAUDE.md, Cursor, or any agent prompt.',
    images: ['/noslop/opengraph-image'],
  },
};

function formatPromptForCopy(raw: string): string {
  return raw
    // Drop the Install section
    .replace(/\n---\n+## Install[\s\S]*?(?=\n---\n)/, '')
    // Drop Lineage and License sections at the end
    .replace(/\n---\n+## Lineage[\s\S]*$/, '')
    // Remove horizontal rules
    .replace(/^---$/gm, '')
    // Strip markdown heading hashes while keeping the heading text
    .replace(/^#{1,6}\s+(.*)$/gm, '$1')
    // Strip bold and italic markers
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    // Collapse 3+ newlines into 2
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default async function NoSlopPage() {
  // Load prompt at request/build time so the client copy handler never has to
  // fetch first (Safari drops clipboard permission after await fetch).
  const rawPrompt = await readFile(
    path.join(process.cwd(), 'public', 'noslop.md'),
    'utf8',
  );
  const prompt = formatPromptForCopy(rawPrompt);

  return (
    <PageLayout wide center>
      <BreadcrumbSchema items={[{ name: 'NoSlop', url: 'https://veda.ng/noslop' }]} />
      <div className='mx-auto flex w-full max-w-2xl flex-col items-center py-8 text-center'>
        <h1 className='text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.15] break-words'>
          NoSlop
        </h1>
        <p className='mt-4 sm:mt-5 text-sm sm:text-base md:text-lg text-muted-foreground max-w-2xl leading-relaxed'>
          Standing agent law against AI slop in prose, UI, and code.
        </p>
        <AuthorByline socials />
        <div className='mt-8 w-full space-y-4'>
          <CommandBlock command='curl -fsSL https://veda.ng/noslop.md -o noslop.md' />
          <div className='flex flex-wrap items-center justify-center gap-3'>
            <Button asChild className='bg-black text-white hover:bg-zinc-800'>
              <a href='/noslop.md' download>Download noslop.md</a>
            </Button>
            <CopyButton text={prompt} />
          </div>
        </div>
      </div>
    </PageLayout>
  );
}
