'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Compass, Mail, CheckCircle2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { createClient } from '@/lib/supabase/client';

// Force dynamic rendering because we use useSearchParams()
export const dynamic = 'force-dynamic';

function VerifyEmailForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'checking' | 'verified' | 'pending' | 'error'>('checking');
  const [email, setEmail] = useState<string>('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const checkVerification = async () => {
      const supabase = createClient();
      
      // Check for verification token in URL hash
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const type = hashParams.get('type');
      
      if (accessToken && type === 'signup') {
        // User clicked verification link - get user to check verification status
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (user && user.email_confirmed_at) {
          setStatus('verified');
          setEmail(user.email || '');
          
          // Redirect to password reset after 2 seconds
          setTimeout(() => {
            router.push('/reset-password?verified=true');
          }, 2000);
        } else {
          setStatus('error');
        }
        return;
      }
      
      // Check current user status
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        setEmail(user.email || '');
        if (user.email_confirmed_at) {
          setStatus('verified');
          setTimeout(() => {
            router.push('/reset-password?verified=true');
          }, 2000);
        } else {
          setStatus('pending');
        }
      } else {
        setStatus('error');
      }
    };
    
    checkVerification();
  }, [router]);

  const handleResendEmail = async () => {
    if (!email) return;
    
    setIsSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email,
      });
      
      if (error) {
        alert('Failed to send verification email. Please try again.');
      } else {
        alert('Verification email sent! Please check your inbox.');
      }
    } catch (err) {
      alert('Failed to send verification email. Please try again.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background via-background to-muted/20">
      <div className="w-full max-w-md space-y-6 p-6">
        <div className="flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Compass className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-2xl font-semibold">ScoutOne</span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {status === 'verified' ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  Email Verified!
                </>
              ) : (
                <>
                  <Mail className="h-5 w-5 text-primary" />
                  Verify Your Email
                </>
              )}
            </CardTitle>
            <CardDescription>
              {status === 'verified'
                ? 'Your email has been verified. Redirecting to password setup...'
                : status === 'pending'
                  ? 'Please check your email and click the verification link.'
                  : status === 'checking'
                    ? 'Checking verification status...'
                    : 'Unable to verify email. Please try again.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {status === 'pending' && (
              <>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-muted-foreground">
                    We sent a verification link to <strong className="text-foreground">{email}</strong>
                  </p>
                </div>
                <div className="space-y-2">
                  <Button onClick={handleResendEmail} disabled={isSending} className="w-full">
                    {isSending ? 'Sending...' : 'Resend Verification Email'}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => router.push('/jobs')}
                    className="w-full"
                  >
                    Continue to Dashboard
                  </Button>
                </div>
              </>
            )}
            {status === 'verified' && (
              <div className="text-center">
                <p className="text-sm text-muted-foreground mb-4">
                  Redirecting you to set up your password...
                </p>
              </div>
            )}
            {status === 'error' && (
              <div className="space-y-2">
                <p className="text-sm text-destructive">
                  Unable to verify your email. Please try signing in or contact support.
                </p>
                <Button onClick={() => router.push('/login')} className="w-full">
                  Go to Sign In
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background via-background to-muted/20">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    }>
      <VerifyEmailForm />
    </Suspense>
  );
}
