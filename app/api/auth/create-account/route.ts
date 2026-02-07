import { NextRequest, NextResponse } from 'next/server';
import { signUp, createProfileFromGuestSession } from '@/lib/supabase/auth';
import { getGuestSession, deleteGuestSession } from '@/lib/db/supabase';
import { generateSecurePassword } from '@/lib/utils/password';
import { createAdminClient } from '@/lib/supabase/admin';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
// Support both SUPABASE_SERVICE_ROLE_KEY and SUPABASE_SECRET_KEY (Vercel integration uses the latter)
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

export async function POST(request: NextRequest) {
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

    const { email, fullName, sessionId } = await request.json();

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api/create-account:entry',message:'Create-account API entry',data:{hasUrl:!!SUPABASE_URL?.trim(),hasAnon:!!SUPABASE_ANON_KEY?.trim(),hasServiceRole:!!SUPABASE_SERVICE_ROLE_KEY?.trim(),sessionIdPrefix:sessionId?.slice?.(0,12)},timestamp:Date.now(),hypothesisId:'H2,H4'})}).catch(()=>{});
    // #endregion
    console.log('[parablr] create-account: entry', { hasUrl: !!SUPABASE_URL?.trim(), hasAnon: !!SUPABASE_ANON_KEY?.trim(), hasServiceRole: !!SUPABASE_SERVICE_ROLE_KEY?.trim(), sessionIdPrefix: sessionId?.slice?.(0, 12) });

    if (!email || !fullName || !sessionId) {
      return NextResponse.json(
        { success: false, error: 'Email, name, and session ID required' },
        { status: 400 }
      );
    }

    // Generate secure password automatically
    const password = generateSecurePassword();

    // Get guest session data
    const guestSession = await getGuestSession(sessionId);
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api/create-account:guest-session',message:'Guest session lookup',data:{guestFound:!!guestSession},timestamp:Date.now(),hypothesisId:'H4'})}).catch(()=>{});
    // #endregion
    console.log('[parablr] create-account: guest session', { guestFound: !!guestSession });
    if (!guestSession) {
      return NextResponse.json(
        { success: false, error: 'Session not found or expired' },
        { status: 404 }
      );
    }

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

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api/create-account:createUser',message:'Supabase createUser result',data:{signUpOk:!signUpError,errorMsg:signUpError?.message||null},timestamp:Date.now(),hypothesisId:'H2'})}).catch(()=>{});
    // #endregion
    console.log('[parablr] create-account: createUser', { ok: !signUpError, error: signUpError?.message ?? null });
    if (signUpError || !signUpData.user) {
      const msg =
        typeof signUpError === 'object' && signUpError !== null
          ? (signUpError as { message?: string; error_description?: string; msg?: string }).message ||
            (signUpError as { error_description?: string }).error_description ||
            (signUpError as { msg?: string }).msg ||
            'Sign up failed'
          : String(signUpError || 'Failed to create user');
      return NextResponse.json(
        { success: false, error: msg },
        { status: 400 }
      );
    }

    const user = signUpData.user;

    // Map guest session data to profile
    try {
      await createProfileFromGuestSession(user.id, {
        ...guestSession.extracted_data,
        email,
        name: fullName,
        conversation: guestSession.conversation,
      });
    } catch (profileError) {
      console.error('Profile creation error:', profileError);
      // Don't fail - profile can be updated later
    }

    // Delete guest session
    await deleteGuestSession(sessionId);

    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'api/create-account:success',message:'Returning create-account success',data:{userId:user.id},timestamp:Date.now(),hypothesisId:'H2'})}).catch(()=>{});
    // #endregion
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
    return NextResponse.json(
      { success: false, error: safeMessage },
      { status: 500 }
    );
  }
}
