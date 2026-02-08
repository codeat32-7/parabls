'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { createClient } from '@/lib/supabase/client';

// Force dynamic rendering because we use useSearchParams()
export const dynamic = 'force-dynamic';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [showSetPassword, setShowSetPassword] = useState(false);
  const [setPasswordEmail, setSetPasswordEmail] = useState('');
  const [setPasswordSending, setSetPasswordSending] = useState(false);
  const [setPasswordSent, setSetPasswordSent] = useState(false);
  const [setPasswordMessage, setSetPasswordMessage] = useState('');

  useEffect(() => {
    // Pre-fill email from query param if present
    const emailParam = searchParams.get('email');
    if (emailParam) {
      const id = setTimeout(() => setEmail(emailParam), 0);
      return () => clearTimeout(id);
    }
  }, [searchParams]);

  useEffect(() => {
    // Check if this is an email verification callback
    const handleEmailVerification = async () => {
      const supabase = createClient();
      
      // Check for auth tokens in URL hash (email verification)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const _type = hashParams.get('type');
        
        if (accessToken) {
          setIsVerifying(true);
          
          // Set the session using the token from URL
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: hashParams.get('refresh_token') || '',
          });
          
          if (error) {
            setIsVerifying(false);
            setError('Verification failed. Please try signing in again.');
            return;
          }
          
          if (data.session) {
            // User is verified and logged in
            const redirect = searchParams.get('redirect') || '/jobs';
            router.push(redirect);
            router.refresh();
          }
        }
      }
      
      // Also check for existing session
      const checkSession = async () => {
        const supabase = createClient();
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const redirect = searchParams.get('redirect') || '/jobs';
          router.push(redirect);
        }
      };
      
      checkSession();
    };

    handleEmailVerification();
  }, [router, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        if (signInError.message.includes('Email not confirmed')) {
          setError('Please verify your email address. Check your inbox for the verification link.');
        } else {
          setError(signInError.message || 'Failed to sign in');
        }
        setIsLoading(false);
        return;
      }

      if (data.session) {
        // Successfully signed in
        const redirect = searchParams.get('redirect') || '/jobs';
        router.push(redirect);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to sign in');
      setIsLoading(false);
    }
  };

  const openSetPasswordDialog = () => {
    setSetPasswordEmail(email);
    setSetPasswordSent(false);
    setSetPasswordMessage('');
    setShowSetPassword(true);
  };

  const handleSendSetPasswordLink = async () => {
    const toSend = setPasswordEmail.trim();
    if (!toSend) return;
    setSetPasswordSending(true);
    setSetPasswordMessage('');
    try {
      const checkRes = await fetch('/api/auth/check-password-set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: toSend }),
      });
      const checkData = checkRes.ok ? await checkRes.json() : null;
      const passwordSet = checkData?.passwordSet ?? false;

      const supabase = createClient();
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const redirectTo = `${origin || (process.env.NEXT_PUBLIC_APP_URL ?? '')}/login?redirect=/reset-password`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(toSend, {
        redirectTo,
      });

      if (resetError) {
        setSetPasswordMessage(resetError.message || 'Failed to send link.');
        setSetPasswordSending(false);
        return;
      }

      setSetPasswordSent(true);
      setSetPasswordMessage(
        passwordSet
          ? 'Check your email for the link to set your password.'
          : "We've sent you a link to set your password. You haven't set one yet—check your email."
      );
    } catch {
      setSetPasswordMessage('Something went wrong. Please try again.');
    } finally {
      setSetPasswordSending(false);
    }
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-primary/10">
        <div className="absolute inset-0 pointer-events-none" aria-hidden>
          <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-primary/8 blur-3xl" />
          <div className="absolute -bottom-32 left-1/3 w-72 h-72 rounded-full bg-muted/50 blur-3xl" />
        </div>
        <Card className="relative z-10 w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Verifying your email...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-gradient-to-b from-primary/5 via-background to-primary/10">
      {/* Art background: soft blurred blobs */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute top-1/2 -right-32 w-80 h-80 rounded-full bg-primary/8 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 w-72 h-72 rounded-full bg-muted/50 blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-64 h-64 rounded-full bg-primary/5 blur-3xl" />
      </div>
      <div className="relative z-10 w-full max-w-md space-y-6 p-6">
        {/* Logo */}
        <div className="flex items-center justify-center">
          <span className="text-4xl font-semibold">parabls</span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Sign In</CardTitle>
            <CardDescription>Welcome back! Sign in to access your account.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={isLoading}
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  disabled={isLoading}
                  required
                />
              </div>
              {error && (
                <div className="text-sm text-destructive bg-destructive/10 p-3 rounded">
                  {error}
                </div>
              )}
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
            <div className="mt-6 pt-4 border-t space-y-3 text-center">
              <p className="text-sm text-muted-foreground">
                Don&apos;t have an account?{' '}
                <button
                  type="button"
                  onClick={() => router.push('/')}
                  className="text-primary font-medium hover:underline"
                >
                  Start a conversation
                </button>
              </p>
              <p className="text-xs text-muted-foreground">
                <button
                  type="button"
                  onClick={openSetPasswordDialog}
                  className="text-primary hover:underline"
                >
                  Set your password
                </button>
                {' '}(first-time or forgot)
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Dialog open={showSetPassword} onOpenChange={setShowSetPassword}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set your password</DialogTitle>
            <DialogDescription>
              Enter your email and we&apos;ll send you a link to set or reset your password. Use this
              if you signed up but haven&apos;t set a password yet, or forgot it.
            </DialogDescription>
          </DialogHeader>
          {!setPasswordSent ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="set-password-email">Email</Label>
                <Input
                  id="set-password-email"
                  type="email"
                  value={setPasswordEmail}
                  onChange={(e) => setSetPasswordEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={setPasswordSending}
                />
              </div>
              {setPasswordMessage && (
                <p className="text-sm text-destructive">{setPasswordMessage}</p>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowSetPassword(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSendSetPasswordLink} disabled={setPasswordSending}>
                  {setPasswordSending ? 'Sending...' : 'Send link'}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{setPasswordMessage}</p>
              <DialogFooter>
                <Button onClick={() => setShowSetPassword(false)}>OK</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function LoginPage() {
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
      <LoginForm />
    </Suspense>
  );
}
