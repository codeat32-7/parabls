'use client';

import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Bell, Search } from 'lucide-react';

const pageTitles: Record<string, { title: string; description: string }> = {
  '/jobs': {
    title: 'Job Intelligence',
    description: 'AI-curated opportunities matching your profile',
  },
  '/criteria': {
    title: 'Scan Criteria',
    description: 'Control how AI searches for jobs',
  },
  '/applications': {
    title: 'Application Review',
    description: 'Track your outreach and applications',
  },
  '/resume': {
    title: 'Resume',
    description: 'Your public profile',
  },
};

export function Header() {
  const pathname = usePathname();
  const pageInfo = pageTitles[pathname] || { title: 'ScoutOne', description: '' };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div>
        <h1 className="text-xl font-semibold">{pageInfo.title}</h1>
        {pageInfo.description && (
          <p className="text-sm text-muted-foreground">{pageInfo.description}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Search className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" className="h-9 w-9">
          <Bell className="h-4 w-4" />
        </Button>
        <Avatar className="h-9 w-9">
          <AvatarFallback className="bg-primary text-primary-foreground text-sm">
            U
          </AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
