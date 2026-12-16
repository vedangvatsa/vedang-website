import { redirect } from 'next/navigation';

type PageProps = {
  searchParams: Promise<{ platform?: string }>;
};

/** Legacy path from the veda.ng local experiment → product home. */
export default async function ViralLegacyRedirect({ searchParams }: PageProps) {
  const params = await searchParams;
  if (params.platform === 'reddit') {
    redirect('/?platform=reddit');
  }
  redirect('/');
}
