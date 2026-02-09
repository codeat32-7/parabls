'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
      
      // Check for auth tokens in URL hash (email verification or password reset)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const type = hashParams.get('type');
        const redirectParam = searchParams.get('redirect');
        
        // If this is a password reset link (type=recovery) and redirect is /reset-password,
        // redirect directly to reset-password page with the hash tokens
        if (accessToken && type === 'recovery' && redirectParam === '/reset-password') {
          // Preserve the hash tokens and redirect to reset-password page
          router.push(`/reset-password${window.location.hash}`);
          return;
        }
        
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
            const redirect = redirectParam || '/jobs';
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
      // Use environment variable if available, otherwise fall back to current origin
      // This ensures production uses the correct Vercel URL
      // IMPORTANT: This URL must be whitelisted in Supabase Dashboard → Authentication → URL Configuration → Redirect URLs
      let baseUrl = process.env.NEXT_PUBLIC_APP_URL;
      if (!baseUrl && typeof window !== 'undefined') {
        baseUrl = window.location.origin;
      }
      if (!baseUrl) {
        setSetPasswordMessage('Configuration error: App URL not set. Please contact support.');
        setSetPasswordSending(false);
        return;
      }
      
      // Ensure URL is absolute with protocol
      const redirectTo = baseUrl.startsWith('http') 
        ? `${baseUrl}/reset-password`
        : `https://${baseUrl}/reset-password`;
      
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/login/page.tsx:169',message:'Password reset redirect URL construction',data:{baseUrl,redirectTo,envVar:process.env.NEXT_PUBLIC_APP_URL,windowOrigin:typeof window !== 'undefined' ? window.location.origin : 'N/A'},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion
      
      console.log('[Password Reset] Redirect URL:', redirectTo);
      console.log('[Password Reset] Make sure this URL is whitelisted in Supabase Dashboard → Authentication → URL Configuration');
      
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(toSend, {
        redirectTo,
      });
      
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/login/page.tsx:177',message:'Password reset email sent result',data:{error:resetError?.message || null,errorCode:resetError?.status || null,email:toSend,redirectTo},timestamp:Date.now(),runId:'run1',hypothesisId:'A'})}).catch(()=>{});
      // #endregion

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
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
        <div className="relative z-10 w-full max-w-md rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6 mx-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/20 border-t-teal-400 mx-auto mb-4" />
            <p className="text-white/70">Verifying your email...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
      <div className="relative z-10 w-full max-w-md space-y-6 p-6">
        <div className="flex items-center justify-center">
          <span className="text-4xl font-semibold text-white">parabls</span>
        </div>

        <div className="rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6">
          <div className="space-y-2 mb-4">
            <h1 className="text-xl font-semibold text-white">Sign In</h1>
            <p className="text-sm text-white/70">Welcome back! Sign in to access your account.</p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-white/80">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={isLoading}
                required
                autoFocus
                className="bg-black/40 border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white/80">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={isLoading}
                required
                className="bg-black/40 border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50"
              />
            </div>
            {error && (
              <div className="text-sm text-red-300 bg-red-500/10 p-3 rounded border border-red-500/20">
                {error}
              </div>
            )}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90 disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
          <div className="mt-6 pt-4 border-t border-white/10 space-y-3 text-center">
            <p className="text-sm text-white/70">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => router.push('/')}
                className="text-teal-400 font-medium hover:text-teal-300 hover:underline"
              >
                Start a conversation
              </button>
            </p>
            <p className="text-xs text-white/60">
              <button
                type="button"
                onClick={openSetPasswordDialog}
                className="text-teal-400 hover:text-teal-300 hover:underline"
              >
                Set your password
              </button>
              {' '}(first-time or forgot)
            </p>
          </div>
        </div>
      </div>

      <Dialog open={showSetPassword} onOpenChange={setShowSetPassword}>
        <DialogContent className="sm:max-w-md bg-white/5 backdrop-blur-[20px] border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Set your password</DialogTitle>
            <DialogDescription className="text-white/70">
              Enter your email and we&apos;ll send you a link to set or reset your password. Use this
              if you signed up but haven&apos;t set a password yet, or forgot it.
            </DialogDescription>
          </DialogHeader>
          {!setPasswordSent ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="set-password-email" className="text-white/80">Email</Label>
                <Input
                  id="set-password-email"
                  type="email"
                  value={setPasswordEmail}
                  onChange={(e) => setSetPasswordEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={setPasswordSending}
                  className="bg-black/40 border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50"
                />
              </div>
              {setPasswordMessage && (
                <p className="text-sm text-red-300">{setPasswordMessage}</p>
              )}
              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowSetPassword(false)}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSendSetPasswordLink}
                  disabled={setPasswordSending}
                  className="bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90 disabled:opacity-50"
                >
                  {setPasswordSending ? 'Sending...' : 'Send link'}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <p className="text-sm text-white/70">{setPasswordMessage}</p>
              <DialogFooter>
                <Button
                  onClick={() => setShowSetPassword(false)}
                  className="bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90"
                >
                  OK
                </Button>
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
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
        <div className="w-full max-w-md rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6 mx-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/20 border-t-teal-400 mx-auto mb-4" />
            <p className="text-white/70">Loading...</p>
          </div>
        </div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}
