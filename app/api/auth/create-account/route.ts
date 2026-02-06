import { NextRequest, NextResponse } from 'next/server';
import { signUp, createProfileFromGuestSession } from '@/lib/supabase/auth';
import { getGuestSession, deleteGuestSession } from '@/lib/db/supabase';

export async function POST(request: NextRequest) {
  try {
    const { email, password, fullName, sessionId } = await request.json();

    if (!email || !password || !fullName || !sessionId) {
      return NextResponse.json(
        { success: false, error: 'Email, password, name, and session ID required' },
        { status: 400 }
      );
    }

    // Get guest session data
    const guestSession = await getGuestSession(sessionId);
    if (!guestSession) {
      return NextResponse.json(
        { success: false, error: 'Session not found or expired' },
        { status: 404 }
      );
    }

    // Create account
    const { user, error: signUpError } = await signUp(email, password, fullName);

    if (signUpError) {
      const msg =
        typeof signUpError === 'object' && signUpError !== null
          ? (signUpError as { message?: string; error_description?: string; msg?: string }).message ||
            (signUpError as { error_description?: string }).error_description ||
            (signUpError as { msg?: string }).msg ||
            'Sign up failed'
          : String(signUpError);
      return NextResponse.json(
        { success: false, error: msg },
        { status: 400 }
      );
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Failed to create user' },
        { status: 500 }
      );
    }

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

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
        },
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
