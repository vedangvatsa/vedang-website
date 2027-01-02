
'use client';

import Link from 'next/link';
import * as React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetClose,
  SheetTitle,
} from '@/components/ui/sheet';
import { ChevronDown, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';

function MobileNavLink({ href, children, onClose }: { href: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClose}
      className="flex min-h-[44px] items-center rounded-md px-1 text-[13px] leading-snug text-foreground transition-colors hover:text-primary active:bg-muted/60"
    >
      <span className="whitespace-nowrap">{children}</span>
    </Link>
  );
}

function MobileNavSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1.5">{title}</p>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">{children}</div>
    </div>
  );
}

export function Header() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const closeMobile = () => setMobileOpen(false);

  return (
    <header className="sticky top-0 z-50 pointer-events-none bg-background/30 backdrop-blur-lg border-b border-border/50">
      <div className="content-width flex h-14 items-center justify-between">
        <Link href="/" className="pointer-events-auto font-semibold tracking-tight text-lg">
          veda.ng
        </Link>
        <div className="pointer-events-auto flex items-center justify-end gap-2 sm:gap-4 ml-auto">
          {/* Desktop navigation */}
          <nav aria-label="Main" className="hidden md:flex items-center gap-1 sm:gap-4 text-[13px] sm:text-sm font-medium">
            <Link href="/essays" className="text-foreground transition-colors hover:text-primary px-1.5 py-1 sm:px-2">
              Essays
            </Link>
            
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 text-foreground transition-colors hover:text-primary px-1.5 py-1 sm:px-2 text-[13px] sm:text-sm font-medium outline-none">
                Resources <ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem asChild>
                  <Link href="/automation">AI Automation</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/mcp">MCP Development</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/agentic">Agentic Web</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/vibecoding">Vibe Coding</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/prompt">Prompt Engineering</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/web3">Web3 Fundamentals</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/scan">Agentic Scanner</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/glossary">Glossary</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/lit">LinkedIn Translator</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/swarm-prediction">Swarm Prediction</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/AIPersonality">AI Personalities</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/noslop">NoSlop</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/blink">Blink Reader</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/say">Voice Reader</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/2027">2027 Outlooks</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/health">Health Protocols</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/ailib">AI Reports Library</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/web3lib">Web3 Reports Library</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1 text-foreground transition-colors hover:text-primary px-1.5 py-1 sm:px-2 text-[13px] sm:text-sm font-medium outline-none">
                About <ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem asChild>
                  <Link href="/about">Full Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/media">Media & Speaking</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/contact">Book a Meeting</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="md:hidden">
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[340px] max-w-[calc(100vw-1.5rem)] px-5 pt-6 overflow-hidden flex flex-col">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <nav aria-label="Main" className="flex flex-col overflow-y-auto flex-1 pb-6">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  <MobileNavLink href="/essays" onClose={closeMobile}>Essays</MobileNavLink>
                  <MobileNavLink href="/about" onClose={closeMobile}>Profile</MobileNavLink>
                  <MobileNavLink href="/media" onClose={closeMobile}>Media & Speaking</MobileNavLink>
                  <MobileNavLink href="/contact" onClose={closeMobile}>Book a Meeting</MobileNavLink>
                </div>

                <Separator className="my-3.5" />

                <MobileNavSection title="Courses">
                  <MobileNavLink href="/automation" onClose={closeMobile}>AI Automation</MobileNavLink>
                  <MobileNavLink href="/mcp" onClose={closeMobile}>MCP</MobileNavLink>
                  <MobileNavLink href="/agentic" onClose={closeMobile}>Agentic Web</MobileNavLink>
                  <MobileNavLink href="/vibecoding" onClose={closeMobile}>Vibe Coding</MobileNavLink>
                  <MobileNavLink href="/prompt" onClose={closeMobile}>Prompt Engineering</MobileNavLink>
                  <MobileNavLink href="/web3" onClose={closeMobile}>Web3</MobileNavLink>
                </MobileNavSection>

                <Separator className="my-3.5" />

                <MobileNavSection title="Tools">
                  <MobileNavLink href="/scan" onClose={closeMobile}>Agentic Scanner</MobileNavLink>
                  <MobileNavLink href="/glossary" onClose={closeMobile}>Glossary</MobileNavLink>
                  <MobileNavLink href="/lit" onClose={closeMobile}>LinkedIn Translator</MobileNavLink>
                  <MobileNavLink href="/swarm-prediction" onClose={closeMobile}>Swarm Prediction</MobileNavLink>
                  <MobileNavLink href="/AIPersonality" onClose={closeMobile}>AI Personalities</MobileNavLink>
                  <MobileNavLink href="/noslop" onClose={closeMobile}>NoSlop</MobileNavLink>
                  <MobileNavLink href="/blink" onClose={closeMobile}>Blink Reader</MobileNavLink>
                  <MobileNavLink href="/say" onClose={closeMobile}>Voice Reader</MobileNavLink>
                </MobileNavSection>

                <Separator className="my-3.5" />

                <MobileNavSection title="Libraries">
                  <MobileNavLink href="/2027" onClose={closeMobile}>2027 Outlooks</MobileNavLink>
                  <MobileNavLink href="/ailib" onClose={closeMobile}>AI Reports</MobileNavLink>
                  <MobileNavLink href="/web3lib" onClose={closeMobile}>Web3 Reports</MobileNavLink>
                  <MobileNavLink href="/health" onClose={closeMobile}>Health Protocols</MobileNavLink>
                </MobileNavSection>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
    