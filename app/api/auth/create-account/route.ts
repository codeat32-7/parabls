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
      return NextResponse.json(
        { success: false, error: signUpError.message },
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
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
