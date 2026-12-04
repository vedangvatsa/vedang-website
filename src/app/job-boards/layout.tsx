import { Metadata } from 'next';
import { pageMetadata, generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = {
  ...generateMetadata({
    title: pageMetadata.jobBoards.title,
    description: pageMetadata.jobBoards.description,
    url: pageMetadata.jobBoards.url,
  }),
  robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
};

export default function JobBoardsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
