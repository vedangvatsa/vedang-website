import { ExternalLink } from 'lucide-react';

/* ─── Published Research Paper Preview Card ─── */
export function ResearchPaper({
  title,
  authors,
  date,
  venue,
  doi,
  abstract,
}: {
  title: string;
  authors: string;
  date: string;
  venue: string;
  doi: string;
  abstract?: string;
}) {
  const url = doi.startsWith('http') ? doi : `https://doi.org/${doi}`;

  return (
    <div className="not-prose my-4 first:mt-0 last:mb-0">
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        style={{ textDecoration: 'none' }}
        className="group block border-l-2 border-[#18181b] pl-3.5 py-0.5 !no-underline hover:!no-underline"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
          <h4 className="text-sm font-semibold text-[#18181b] leading-snug">
            {title}
          </h4>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#18181b] underline underline-offset-2 shrink-0">
            Read the full paper
            <ExternalLink className="w-3 h-3" />
          </span>
        </div>

        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#52525b]">
          <span>{authors}</span>
          <span className="text-[#d4d4d8]">·</span>
          <span>{venue}</span>
          <span className="text-[#d4d4d8]">·</span>
          <span>{date}</span>
        </div>

        {abstract && (
          <p className="mt-1 text-xs text-[#52525b] leading-snug line-clamp-2">
            {abstract}
          </p>
        )}
      </a>
    </div>
  );
}

