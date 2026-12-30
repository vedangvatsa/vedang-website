import { ReactNode } from 'react';
import { PageLayout } from '@/components/page-layout';

export default function AiPersonalityLayout({ children }: { children: ReactNode }) {
  return <PageLayout>{children}</PageLayout>;
}
