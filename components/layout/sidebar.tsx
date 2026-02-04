'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  Briefcase, 
  SlidersHorizontal, 
  Send, 
  FileText,
  Compass
} from 'lucide-react';

const navItems = [
  {
    name: 'Jobs',
    href: '/jobs',
    icon: Briefcase,
    description: 'AI-curated opportunities',
  },
  {
    name: 'Criteria',
    href: '/criteria',
    icon: SlidersHorizontal,
    description: 'Search settings',
  },
  {
    name: 'Applications',
    href: '/applications',
    icon: Send,
    description: 'Track progress',
  },
  {
    name: 'Resume',
    href: '/resume',
    icon: FileText,
    description: 'Public profile',
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Compass className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-semibold">ScoutOne</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <item.icon className="h-5 w-5" />
                <div className="flex flex-col">
                  <span>{item.name}</span>
                  {!isActive && (
                    <span className="text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-4">
          <div className="rounded-lg bg-muted p-3">
            <p className="text-xs text-muted-foreground">
              AI-powered job search that works for you
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
