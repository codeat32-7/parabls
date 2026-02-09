'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createClient } from '@/lib/supabase/client';

// Force dynamic rendering because we use useSearchParams()
export const dynamic = 'force-dynamic';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient();
      
      // Check for auth tokens in URL hash (from password reset email link)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const type = hashParams.get('type');
        
        console.log('[Reset Password] Hash params:', { 
          hasAccessToken: !!accessToken, 
          type,
          pathname: window.location.pathname 
        });
        
        // Password reset links have type=recovery
        if (accessToken && (type === 'recovery' || type === 'signup')) {
          setIsVerifying(true);
          
          // Set the session using the token from URL
          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: hashParams.get('refresh_token') || '',
          });
          
          if (error) {
            console.error('[Reset Password] Session error:', error);
            setIsVerifying(false);
            setError('Failed to verify reset link. Please request a new one.');
            return;
          }
          
          if (data.session) {
            setIsVerified(true);
            setIsVerifying(false);
            // Clear the hash from URL
            window.history.replaceState(null, '', window.location.pathname);
            return;
          }
        } else if (accessToken) {
          // Has token but wrong type - might be from a different flow
          console.warn('[Reset Password] Unexpected token type:', type);
        }
      }
      
      // Check for existing session
      const { data: { session } } = await supabase.auth.getSession();
      
      // If user has a session (from password reset link or already logged in), allow them to set password
      // Password reset doesn't require email verification
      if (session) {
        setIsVerified(true);
      } else if (searchParams.get('verified') === 'true') {
        // Coming from verify-email page, check if email is confirmed
        const { data: { user } } = await supabase.auth.getUser();
        if (user?.email_confirmed_at) {
          setIsVerified(true);
        } else {
          router.push('/verify-email');
        }
      } else {
        // No session and not from verify flow - redirect to login
        router.push('/login');
      }
    };
    
    checkSession();
  }, [router, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) {
        throw updateError;
      }

      // Mark that user has set their own password (so sign-out prompt won't show)
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordSetByUser: true }),
      });

      setSuccess(true);

      // Redirect to jobs page after 2 seconds
      setTimeout(() => {
        router.push('/jobs');
        router.refresh();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update password');
      setIsLoading(false);
    }
  };

  if (!isVerified || isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
        <div className="w-full max-w-md rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6 mx-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-white/20 border-t-teal-400 mx-auto mb-4" />
            <p className="text-white/70">
              {isVerifying ? 'Verifying reset link...' : 'Verifying your email...'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
        <div className="w-full max-w-md space-y-6 p-6">
          <div className="flex items-center justify-center">
            <span className="text-2xl font-semibold text-white">parabls</span>
          </div>
          <div className="rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6">
            <div className="text-center space-y-4">
              <CheckCircle2 className="h-12 w-12 text-teal-400 mx-auto" />
              <h3 className="text-lg font-semibold text-white">Password Set Successfully!</h3>
              <p className="text-sm text-white/70">
                Redirecting you to your dashboard...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
      <div className="w-full max-w-md space-y-6 p-6">
        <div className="flex items-center justify-center">
          <span className="text-2xl font-semibold text-white">parabls</span>
        </div>
        <div className="rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-6">
          <div className="space-y-2 mb-4">
            <h1 className="text-xl font-semibold text-white flex items-center gap-2">
              <Lock className="h-5 w-5 text-teal-400" />
              Set Your Password
            </h1>
            <p className="text-sm text-white/70">
              Your email has been verified! Please set a password for your account.
            </p>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password" className="text-white/80">New Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                disabled={isLoading}
                required
                minLength={6}
                className="bg-black/40 border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50"
              />
              <p className="text-xs text-white/60">At least 6 characters</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-white/80">Confirm Password</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                disabled={isLoading}
                required
                minLength={6}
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
              {isLoading ? 'Setting Password...' : 'Set Password'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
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
      <ResetPasswordForm />
    </Suspense>
  );
}
