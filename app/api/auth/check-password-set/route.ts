// ============================================
// parablr - Check if user has set their own password (by email)
// ============================================
// Used on login page to show tailored message when sending "Set your password" link.
// Uses service role to look up profile by email.

import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email required' },
        { status: 400 }
      );
    }

    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('password_set_by_user')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      console.error('check-password-set error:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to check' },
        { status: 500 }
      );
    }

    const passwordSet = data?.password_set_by_user ?? false;
    return NextResponse.json({ success: true, passwordSet });
  } catch (err) {
    console.error('check-password-set:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to check' },
      { status: 500 }
    );
  }
}
