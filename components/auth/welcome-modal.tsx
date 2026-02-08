'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export function WelcomeModal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  const welcome = searchParams.get('welcome') === '1';

  useEffect(() => {
    setOpen(welcome);
  }, [welcome]);

  const dismiss = () => {
    setOpen(false);
    const path = typeof window !== 'undefined' ? window.location.pathname : '/jobs';
    router.replace(path, { scroll: false });
  };

  return (
    <Dialog open={open} onOpenChange={(open) => !open && dismiss()}>
      <DialogContent className="sm:max-w-md" showCloseButton onPointerDownOutside={dismiss}>
        <DialogHeader>
          <DialogTitle>Welcome to parabls</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            We're mapping your preferences from our conversation into your Criteria. You can explore the app now—we'll have everything ready in a moment.
          </p>
          <p className="text-sm text-muted-foreground">
            If you open Criteria and see "Mapping...", just give it a few seconds and refresh.
          </p>
          <Button onClick={dismiss} className="w-full">
            Get started
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
