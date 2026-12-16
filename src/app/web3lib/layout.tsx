import { Metadata } from 'next';
import { ReactNode } from 'react';
import { PageLayout } from '@/components/page-layout';
import { pageMetadata, generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.web3Reports.title,
  description: pageMetadata.web3Reports.description,
  url: pageMetadata.web3Reports.url,
  ogImage: pageMetadata.web3Reports.ogImage,
  ogImageAlt: 'Web3 Reports Library',
});

export default function Web3ReportsLayout({ children }: { children: ReactNode }) {
  return <PageLayout>{children}</PageLayout>;
}