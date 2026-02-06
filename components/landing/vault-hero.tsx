'use client';

import { Button } from '@/components/ui/button';

/** Segmented concentric rings (vault) with central CTA card. */
export function VaultHero({ onStart }: { onStart: () => void }) {
  return (
    <section className="relative flex min-h-[85vh] flex-col items-center justify-center overflow-hidden bg-muted/40 px-4 py-16">
      {/* Subtle texture */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23000\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")' }} />

      {/* Vault: concentric segmented rings with 3D feel */}
      <div className="relative flex items-center justify-center">
        <svg
          className="h-[min(72vw,520px)] w-[min(72vw,520px)] drop-shadow-xl"
          viewBox="0 0 320 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden
        >
          <defs>
            <linearGradient id="vault-edge" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(215,20%,92%)" />
              <stop offset="100%" stopColor="hsl(215,25%,85%)" />
            </linearGradient>
            <filter id="vault-shadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="4" stdDeviation="8" floodOpacity="0.12" />
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.08" />
            </filter>
          </defs>
          <g filter="url(#vault-shadow)">
            {/* Outer ring: 12 segments */}
            <circle cx="160" cy="160" r="132" stroke="url(#vault-edge)" strokeWidth="18" fill="white" />
            <circle cx="160" cy="160" r="132" stroke="hsl(215,28%,82%)" strokeWidth="1.5" fill="none" strokeDasharray="3 66" />
            {/* Middle ring: 8 segments */}
            <circle cx="160" cy="160" r="92" stroke="url(#vault-edge)" strokeWidth="14" fill="white" />
            <circle cx="160" cy="160" r="92" stroke="hsl(215,28%,82%)" strokeWidth="1.5" fill="none" strokeDasharray="3 69" />
            {/* Inner ring: 6 segments */}
            <circle cx="160" cy="160" r="52" stroke="url(#vault-edge)" strokeWidth="10" fill="white" />
            <circle cx="160" cy="160" r="52" stroke="hsl(215,28%,82%)" strokeWidth="1.5" fill="none" strokeDasharray="3 51" />
            {/* Center hub */}
            <circle cx="160" cy="160" r="18" fill="white" stroke="url(#vault-edge)" strokeWidth="2" />
          </g>
        </svg>

        {/* Central CTA card */}
        <div className="absolute left-1/2 top-1/2 w-[min(88%,320px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border/60 bg-card p-6 text-center shadow-xl">
          <div className="mb-3 flex justify-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <span className="text-lg font-semibold text-primary">S</span>
            </div>
          </div>
          <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            Your next role is out there
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell Scout about yourself in a short conversation. We’ll find jobs that match.
          </p>
          <Button onClick={onStart} className="mt-5 w-full sm:w-auto" size="lg">
            Start with Scout
          </Button>
        </div>
      </div>

      {/* Optional: side curves (partial rings) for depth */}
      <div className="pointer-events-none absolute -left-[20%] top-1/2 hidden -translate-y-1/2 opacity-30 sm:block">
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" className="h-48 w-48">
          <circle cx="120" cy="120" r="100" stroke="hsl(215,25%,88%)" strokeWidth="12" fill="none" strokeDasharray="80 200" />
        </svg>
      </div>
      <div className="pointer-events-none absolute -right-[20%] top-1/2 hidden -translate-y-1/2 opacity-30 sm:block">
        <svg width="240" height="240" viewBox="0 0 240 240" fill="none" className="h-48 w-48">
          <circle cx="120" cy="120" r="100" stroke="hsl(215,25%,88%)" strokeWidth="12" fill="none" strokeDasharray="80 200" strokeDashoffset="120" />
        </svg>
      </div>
    </section>
  );
}
