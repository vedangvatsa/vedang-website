import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const siteUrl = 'https://viralonsocial.xyz';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Viral on Social',
    template: '%s | Viral on Social',
  },
  description:
    'Browse high-performing posts on X (outlier scores vs typical engagement) and Reddit threads with 100k+ upvotes from a curated scrape.',
  openGraph: {
    title: 'Viral on Social',
    description: 'X outlier feed and 100k+ Reddit post index for research and inspiration.',
    url: siteUrl,
    siteName: 'Viral on Social',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:shadow"
        >
          Skip to content
        </a>
        {children}
        <footer className="content-width py-10 text-center text-xs text-muted-foreground">
          <p>
            Questions?{' '}
            <a href="mailto:hi@viralonsocial.xyz" className="font-medium text-primary hover:underline">
              hi@viralonsocial.xyz
            </a>
          </p>
        </footer>
      </body>
    </html>
  );
}
