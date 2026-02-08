'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  Briefcase, 
  SlidersHorizontal, 
  Send, 
  FileText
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
  const [criteriaIncomplete, setCriteriaIncomplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/criteria')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success && data.criteriaComplete === false) {
          setCriteriaIncomplete(true);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-card">
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center border-b border-border px-6">
          <span className="text-2xl font-semibold">parabls</span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
            const showCriteriaBadge = item.href === '/criteria' && criteriaIncomplete;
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
                <item.icon className="h-5 w-5 shrink-0" />
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    {item.name}
                    {showCriteriaBadge && (
                      <span className="rounded-full bg-amber-500/90 text-[10px] font-medium text-white px-1.5 py-0.5 shrink-0">
                        Complete your criteria
                      </span>
                    )}
                  </span>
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
