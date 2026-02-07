// ============================================
// parablr - Middleware for Route Protection
// ============================================
// Protects authenticated routes and refreshes Supabase sessions

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return response;
  }

  // Create Supabase client for middleware
  const supabase = createServerClient(
    supabaseUrl,
    supabaseAnonKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Protected routes (require authentication)
  const protectedRoutes = ['/jobs', '/criteria', '/applications', '/resume'];
  const isProtectedRoute = protectedRoutes.some((route) =>
    request.nextUrl.pathname.startsWith(route)
  );

  // Public routes (allow unauthenticated access)
  const publicRoutes = ['/', '/login', '/onboarding', '/verify-email', '/reset-password', '/api/chat', '/api/auth/create-account', '/api/guest-session'];
  const isPublicRoute =
    publicRoutes.some((route) => request.nextUrl.pathname === route) ||
    request.nextUrl.pathname.startsWith('/api/');

  // Redirect unauthenticated users from protected routes
  if (isProtectedRoute && !user) {
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'middleware.ts:redirect-no-user',message:'Redirecting to / - no user on protected route',data:{pathname:request.nextUrl.pathname},timestamp:Date.now(),hypothesisId:'H5'})}).catch(()=>{});
    // #endregion
    console.log('[parablr] middleware: redirect to / (no user)', { pathname: request.nextUrl.pathname });
    const redirectUrl = new URL('/', request.url);
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Redirect authenticated users away from home page to jobs
  if (request.nextUrl.pathname === '/' && user) {
    const redirectPath = request.nextUrl.searchParams.get('redirect') || '/jobs';
    return NextResponse.redirect(new URL(redirectPath, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
