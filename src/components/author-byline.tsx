import Link from 'next/link';
import { ArrowUpRight, Linkedin, Mail } from 'lucide-react';
import { XBrandIcon } from '@/components/x-brand-icon';
import { cn } from '@/lib/utils';

interface AuthorBylineProps {
  /** Optional extra links or labels shown after the author name, e.g. { label: 'GitHub', href: '...' } */
  links?: { label: string; href?: string; noSeparator?: boolean }[];
  /** Show X and LinkedIn icons after the name */
  socials?: boolean;
  className?: string;
}

export function AuthorByline({ links, socials = false, className }: AuthorBylineProps) {
  return (
    <div className={cn('mt-8 flex items-center justify-center gap-3', className)}>
      <Link href="/about" aria-label="About Vedang Vatsa">
        <img
          src="/images/ved.png"
          alt=""
          aria-hidden
          width={40}
          height={40}
          className="h-10 w-10 rounded-full object-cover"
        />
      </Link>
      <div className="flex flex-wrap items-center justify-center gap-y-1 text-sm">
        <Link
          href="/about"
          className="whitespace-nowrap font-medium text-foreground hover:text-primary transition-colors"
        >
          Vedang Vatsa
        </Link>
        {socials && (
          <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground">
            <Link
              href="https://x.com/vedangvatsa"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="X"
              className="p-1.5 hover:text-foreground transition-colors"
            >
              <XBrandIcon className="h-4 w-4" />
            </Link>
            <Link
              href="https://linkedin.com/in/vedangvatsa"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="p-1.5 hover:text-foreground transition-colors"
            >
              <Linkedin className="h-4 w-4" />
            </Link>
            <Link
              href="mailto:vatsvedang@gmail.com"
              aria-label="Email"
              className="p-1.5 hover:text-foreground transition-colors"
            >
              <Mail className="h-4 w-4" />
            </Link>
          </span>
        )}
        {links?.map((link) => {
          const isExternalOrFile = link.href?.startsWith('http') || link.href?.endsWith('.pdf');
          return (
            <span
              key={link.label}
              className={cn(
                'inline-flex items-center whitespace-nowrap',
                link.noSeparator && 'ml-2'
              )}
            >
              {!link.noSeparator && <span className="mx-2 text-muted-foreground">|</span>}
              {link.href ? (
                <Link
                  href={link.href}
                  target={isExternalOrFile ? '_blank' : undefined}
                  rel={isExternalOrFile ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-0.5 font-medium text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground" />
                </Link>
              ) : (
                <span className="text-muted-foreground">{link.label}</span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
