import { Metadata } from 'next';
import { ReactNode } from 'react';
import { PageLayout } from '@/components/page-layout';
import { pageMetadata, generateMetadata } from '@/lib/metadata';

export const metadata: Metadata = generateMetadata({
  title: pageMetadata.aiReports.title,
  description: pageMetadata.aiReports.description,
  url: pageMetadata.aiReports.url,
  ogImage: pageMetadata.aiReports.ogImage,
  ogImageAlt: 'AI Reports & Research Library',
});

export default function AIReportsLayout({ children }: { children: ReactNode }) {
  return <PageLayout>{children}</PageLayout>;
}