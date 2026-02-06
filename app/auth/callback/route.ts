// ============================================
// ScoutOne - Auth Callback Handler
// ============================================
// Handles email verification and OAuth callbacks from Supabase

import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const hash = requestUrl.hash;

  if (code || hash) {
    const supabase = await createClient();
    
    // Handle email verification or OAuth callback
    if (code) {
      // OAuth callback
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        console.error('Auth callback error:', error);
        return NextResponse.redirect(new URL('/login?error=verification_failed', request.url));
      }
    } else if (hash) {
      // Email verification (handled client-side, but we can verify here)
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        console.error('Session error:', error);
        return NextResponse.redirect(new URL('/login?error=verification_failed', request.url));
      }
    }

    // Success - redirect to jobs or requested redirect
    const redirectTo = requestUrl.searchParams.get('redirect') || '/jobs';
    return NextResponse.redirect(new URL(redirectTo, request.url));
  }

  // No code or hash - redirect to login
  return NextResponse.redirect(new URL('/login', request.url));
}
