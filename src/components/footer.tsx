import { BookOpen, Facebook, Instagram, Linkedin, Mail, Send, Youtube } from 'lucide-react';
import { XBrandIcon } from '@/components/x-brand-icon';
import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-border/30 py-6">
      <div className="content-width">
        <div className="flex items-center justify-center gap-2 sm:gap-4 text-foreground/75">
          <Link href="https://x.com/vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="X" className="p-2 hover:text-foreground transition-colors">
            <XBrandIcon className="h-4 w-4" />
          </Link>
          <Link href="https://linkedin.com/in/vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="p-2 hover:text-foreground transition-colors">
            <Linkedin className="h-4 w-4" />
          </Link>
          <Link href="https://www.youtube.com/@vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="p-2 hover:text-foreground transition-colors">
            <Youtube className="h-4 w-4" />
          </Link>
          <Link href="https://www.instagram.com/vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="p-2 hover:text-foreground transition-colors">
            <Instagram className="h-4 w-4" />
          </Link>
          <Link href="https://www.facebook.com/vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="p-2 hover:text-foreground transition-colors">
            <Facebook className="h-4 w-4" />
          </Link>
          <Link href="https://scholar.google.com/citations?user=aW2dd0IAAAAJ&hl=en" target="_blank" rel="noopener noreferrer" aria-label="Google Scholar" className="p-2 hover:text-foreground transition-colors">
            <BookOpen className="h-4 w-4" />
          </Link>
          <Link href="https://t.me/vedangvatsa" target="_blank" rel="noopener noreferrer" aria-label="Telegram" className="p-2 hover:text-foreground transition-colors">
            <Send className="h-4 w-4" />
          </Link>
          <Link href="mailto:vatsvedang@gmail.com" aria-label="Email" className="p-2 hover:text-foreground transition-colors">
            <Mail className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
