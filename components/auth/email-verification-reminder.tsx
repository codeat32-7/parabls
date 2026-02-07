'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, Mail, X } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

interface EmailVerificationReminderProps {
  userId: string;
  email: string;
  createdAt: string; // ISO date string
}

export function EmailVerificationReminder({ userId, email, createdAt }: EmailVerificationReminderProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [canSkip, setCanSkip] = useState(true);
  
  useEffect(() => {
    const checkVerificationStatus = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user || user.email_confirmed_at) {
        // Already verified, don't show reminder
        return;
      }
      
      const accountCreatedAt = new Date(createdAt);
      const now = new Date();
      const hoursSinceCreation = (now.getTime() - accountCreatedAt.getTime()) / (1000 * 60 * 60);
      
      // Show reminder after 24 hours
      if (hoursSinceCreation >= 24) {
        // After 72 hours, can't skip
        if (hoursSinceCreation >= 72) {
          setCanSkip(false);
        }
        setOpen(true);
      }
    };
    
    checkVerificationStatus();
  }, [createdAt]);

  const handleSendVerificationEmail = async () => {
    setIsSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });
      
      if (error) {
        console.error('Error sending verification email:', error);
        alert('Failed to send verification email. Please try again.');
      } else {
        alert('Verification email sent! Please check your inbox.');
      }
    } catch (err) {
      console.error('Error:', err);
      alert('Failed to send verification email. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyNow = () => {
    router.push('/verify-email');
  };

  const handleSkip = () => {
    if (canSkip) {
      setOpen(false);
      // Store skip timestamp to check again later
      localStorage.setItem(`verification_reminder_skipped_${userId}`, new Date().toISOString());
    }
  };

  if (!open) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen && canSkip) {
        handleSkip();
      }
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            <DialogTitle>
              {canSkip ? 'Verify Your Email' : 'Email Verification Required'}
            </DialogTitle>
          </div>
          <DialogDescription>
            {canSkip
              ? 'Please verify your email address to secure your account and set your password.'
              : 'You must verify your email address to continue using parablr. This helps keep your account secure.'}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-sm text-muted-foreground">
              We&apos;ll send a verification link to <strong className="text-foreground">{email}</strong>
            </p>
          </div>
          
          {!canSkip && (
            <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <p>After 72 hours, email verification is required to continue using the platform.</p>
            </div>
          )}
          
          <div className="flex gap-2">
            {canSkip && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSkip}
                className="flex-1"
              >
                Remind Me Later
              </Button>
            )}
            <Button
              type="button"
              onClick={handleSendVerificationEmail}
              disabled={isSending}
              className="flex-1"
            >
              {isSending ? 'Sending...' : 'Send Verification Email'}
            </Button>
            <Button
              type="button"
              onClick={handleVerifyNow}
              variant="default"
            >
              Verify Now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
