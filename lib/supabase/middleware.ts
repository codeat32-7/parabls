// ============================================
// ScoutOne - Supabase Middleware Client Helper
// ============================================
// Helper for creating Supabase client in middleware context

import { createServerClient } from '@supabase/ssr';
import { type NextRequest } from 'next/server';

export function createMiddlewareClient(request: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll() {
          // Cookies are set via response in middleware
        },
      },
    }
  );
}
