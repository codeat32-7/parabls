import { NextRequest, NextResponse } from 'next/server';
import { createProfileFromGuestSession } from '@/lib/supabase/auth';
import { getGuestSession, deleteGuestSession } from '@/lib/db/supabase';
import { generateSecurePassword } from '@/lib/utils/password';
import { createAdminClient } from '@/lib/supabase/admin';
import { logOnboardingEvent } from '@/lib/onboarding-log';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Support both SUPABASE_SERVICE_ROLE_KEY and SUPABASE_SECRET_KEY (Vercel integration uses the latter)
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

export async function POST(request: NextRequest) {
  let requestSessionId: string | undefined;
  try {
    if (!SUPABASE_URL?.trim() || !SUPABASE_ANON_KEY?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Supabase URL and Anon Key are required. In Vercel: Settings → Environment Variables → add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from your Supabase project (Settings → API).',
        },
        { status: 503 }
      );
    }
    if (!SUPABASE_SERVICE_ROLE_KEY?.trim()) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Supabase Service Role Key is required for account creation. In Vercel: Settings → Environment Variables → add SUPABASE_SERVICE_ROLE_KEY or SUPABASE_SECRET_KEY (from Supabase Settings → API → service_role secret). If using Vercel-Supabase integration, SUPABASE_SECRET_KEY should already be synced.',
        },
        { status: 503 }
      );
    }

    let email: string;
    let fullName: string;
    let sessionId: string;
    try {
      const body = await request.json();
      email = body.email;
      fullName = body.fullName;
      sessionId = body.sessionId;
      requestSessionId = body.sessionId;
    } catch (parseErr) {
      await logOnboardingEvent('unknown', 'create_account_error', {
        message: 'Invalid request body',
      });
      return NextResponse.json(
        { success: false, error: 'Invalid request body' },
        { status: 400 }
      );
    }

    // Normalize: trim and remove spaces from email (AI sometimes returns "i n b a r a j b 91 + josh@gmail.com")
    if (typeof email === 'string') {
      email = email.trim().replace(/\s+/g, '');
    }
    if (typeof fullName === 'string') {
      fullName = fullName.trim() || 'User';
    }

    console.log('[parablr] create-account: entry', { hasUrl: !!SUPABASE_URL?.trim(), hasAnon: !!SUPABASE_ANON_KEY?.trim(), hasServiceRole: !!SUPABASE_SERVICE_ROLE_KEY?.trim(), sessionIdPrefix: sessionId?.slice?.(0, 12) });

    if (!email || !fullName || !sessionId) {
      await logOnboardingEvent(sessionId || 'unknown', 'create_account_error', {
        message: 'Email, name, or session ID missing',
      });
      return NextResponse.json(
        { success: false, error: 'Email, name, and session ID required' },
        { status: 400 }
      );
    }

    await logOnboardingEvent(sessionId, 'create_account_started', {
      message: 'Request reached API',
    });

    // Generate secure password automatically
    const password = generateSecurePassword();

    // Get guest session data
    const guestSession = await getGuestSession(sessionId);
    console.log('[parablr] create-account: guest session', { guestFound: !!guestSession });
    if (!guestSession) {
      await logOnboardingEvent(sessionId, 'guest_session_missing', {
        message: 'Session not found or expired',
      });
      return NextResponse.json(
        { success: false, error: 'Session not found or expired' },
        { status: 404 }
      );
    }
    await logOnboardingEvent(sessionId, 'guest_session_found', { message: 'Guest session loaded' });

    // Create account using admin client to bypass email verification requirement
    const adminSupabase = createAdminClient();
    const { data: signUpData, error: signUpError } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email so user can login immediately
      user_metadata: {
        full_name: fullName,
      },
    });

    console.log('[parablr] create-account: createUser', { ok: !signUpError, error: signUpError?.message ?? null });
    if (signUpError || !signUpData.user) {
      const msg =
        typeof signUpError === 'object' && signUpError !== null
          ? (signUpError as { message?: string; error_description?: string; msg?: string }).message ||
            (signUpError as { error_description?: string }).error_description ||
            (signUpError as { msg?: string }).msg ||
            'Sign up failed'
          : String(signUpError || 'Failed to create user');
      await logOnboardingEvent(sessionId, 'user_create_error', {
        message: msg,
        payload: { code: (signUpError as { code?: string })?.code },
      });
      return NextResponse.json(
        { success: false, error: msg },
        { status: 400 }
      );
    }
    await logOnboardingEvent(sessionId, 'user_created', { message: 'Auth user created' });

    const user = signUpData.user;

    // Map guest session data to profile
    try {
      await createProfileFromGuestSession(user.id, {
        ...guestSession.extracted_data,
        email,
        name: fullName,
        conversation: guestSession.conversation,
      });
      await logOnboardingEvent(sessionId, 'profile_created', { message: 'Profile created' });
    } catch (profileError) {
      console.error('Profile creation error:', profileError);
      await logOnboardingEvent(sessionId, 'profile_error', {
        message: profileError instanceof Error ? profileError.message : String(profileError),
      });
      // Don't fail - profile can be updated later
    }

    // Delete guest session
    await deleteGuestSession(sessionId);

    await logOnboardingEvent(sessionId, 'create_account_success', { message: 'Account created, returning temp password' });
    console.log('[parablr] create-account: success', { userId: user.id });
    // Generate a session token for the user so they can login immediately
    // Note: We'll sign them in client-side with the password
    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
        },
        temporaryPassword: password, // Return password so frontend can sign in immediately
        message: 'Account created successfully. You can sign in immediately. Please verify your email within 24-72 hours to set your own password.',
      },
    });
  } catch (error) {
    console.error('Create account error:', error);
    const message =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'Internal server error';
    const safeMessage =
      message.includes('SUPABASE_SERVICE_ROLE_KEY') || message.includes('required for admin')
        ? 'Server configuration error. Add SUPABASE_SERVICE_ROLE_KEY in Vercel (Project Settings → API → service_role).'
        : message;
    if (typeof requestSessionId !== 'undefined') {
      await logOnboardingEvent(requestSessionId, 'create_account_error', {
        message: safeMessage,
      });
    }
    return NextResponse.json(
      { success: false, error: safeMessage },
      { status: 500 }
    );
  }
}
