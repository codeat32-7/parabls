# Password Reset Configuration Guide

## Overview

This document explains how password reset works in parabls, the configuration required, and troubleshooting steps for redirect issues.

## How Password Reset Works

### Flow

1. **User requests password reset:**
   - User clicks "Set your password" on the login page (`/login`)
   - Enters their email address
   - System calls `supabase.auth.resetPasswordForEmail()` with a redirect URL

2. **Email sent:**
   - Supabase sends an email with a password reset link
   - The link contains authentication tokens in the URL hash (`#access_token=...&type=recovery`)

3. **User clicks email link:**
   - Supabase redirects to the configured `redirectTo` URL
   - The URL includes tokens in the hash: `https://your-app.vercel.app/reset-password#access_token=...&type=recovery`

4. **Reset password page handles tokens:**
   - `/reset-password` page extracts tokens from URL hash
   - Sets the session using `supabase.auth.setSession()`
   - User can then set their new password

## Configuration Requirements

### 1. Environment Variable (Vercel)

**Required:** Set `NEXT_PUBLIC_APP_URL` in Vercel environment variables.

**Steps:**
1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables
2. Add:
   ```
   NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
   ```
   Replace `your-app.vercel.app` with your actual Vercel domain
3. Redeploy the application

**Why:** The code uses this to construct the redirect URL. If not set, it falls back to `window.location.origin`, which may not work correctly in all scenarios.

### 2. Supabase Redirect URL Whitelist

**Critical:** The redirect URL must be whitelisted in Supabase Dashboard.

**Steps:**
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **Authentication** → **URL Configuration**
4. Under **Redirect URLs**, add:
   ```
   https://your-app.vercel.app/reset-password
   ```
   Replace `your-app.vercel.app` with your actual Vercel domain
5. Click **Save**

**Why:** Supabase security requires all redirect URLs to be explicitly whitelisted. If the URL is not whitelisted, Supabase will reject the redirect and may send users to a default/fallback URL (often the Vercel domain root), causing the "redirects to Vercel instead of reset-password page" issue.

### 3. Local Development

For local development, add to `.env.local`:
```
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

And in Supabase Dashboard → Authentication → URL Configuration → Redirect URLs, add:
```
http://localhost:3000/reset-password
```

## Code Implementation

### Login Page (`app/login/page.tsx`)

The `handleSendSetPasswordLink` function constructs the redirect URL:

```typescript
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '');
const redirectTo = `${baseUrl}/reset-password`;

const { error: resetError } = await supabase.auth.resetPasswordForEmail(toSend, {
  redirectTo,
});
```

**Key points:**
- Uses `NEXT_PUBLIC_APP_URL` environment variable if available
- Falls back to `window.location.origin` if env var not set
- Constructs absolute URL: `https://your-app.vercel.app/reset-password`
- Includes console logging for debugging

### Reset Password Page (`app/reset-password/page.tsx`)

The page handles the redirect and token extraction:

```typescript
// Check for auth tokens in URL hash (from password reset email link)
if (typeof window !== 'undefined' && window.location.hash) {
  const hashParams = new URLSearchParams(window.location.hash.substring(1));
  const accessToken = hashParams.get('access_token');
  const type = hashParams.get('type');
  
  // Password reset links have type=recovery
  if (accessToken && (type === 'recovery' || type === 'signup')) {
    // Set the session using the token from URL
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: hashParams.get('refresh_token') || '',
    });
    
    if (data.session) {
      setIsVerified(true);
      // Clear the hash from URL
      window.history.replaceState(null, '', window.location.pathname);
    }
  }
}
```

**Key points:**
- Extracts tokens from URL hash (`#access_token=...&type=recovery`)
- Validates token type (`recovery` or `signup`)
- Sets session using tokens
- Clears hash from URL after processing
- Allows password reset if session exists (doesn't require `email_confirmed_at`)

## Troubleshooting

### Issue: Redirects to Vercel domain root instead of `/reset-password`

**Symptoms:**
- User clicks password reset link from email
- Gets redirected to `https://your-app.vercel.app` instead of `https://your-app.vercel.app/reset-password`

**Causes:**
1. Redirect URL not whitelisted in Supabase Dashboard
2. `NEXT_PUBLIC_APP_URL` not set in Vercel
3. URL format mismatch (e.g., missing `https://` or trailing slash)

**Solutions:**
1. **Check Supabase whitelist:**
   - Go to Supabase Dashboard → Authentication → URL Configuration
   - Verify `https://your-app.vercel.app/reset-password` is in Redirect URLs
   - Ensure exact match (including protocol and path)

2. **Check environment variable:**
   - Verify `NEXT_PUBLIC_APP_URL` is set in Vercel
   - Check browser console for log: `[Password Reset] Redirect URL: ...`
   - Ensure the logged URL matches what's whitelisted in Supabase

3. **Verify URL format:**
   - Should be: `https://your-app.vercel.app/reset-password`
   - No trailing slash
   - Must include `https://` protocol
   - Path must be exactly `/reset-password`

### Issue: "Failed to verify reset link" error

**Symptoms:**
- User lands on `/reset-password` page
- Sees error: "Failed to verify reset link. Please request a new one."

**Causes:**
1. Token expired (reset links expire after a certain time)
2. Token already used
3. Invalid token format

**Solutions:**
1. Request a new password reset link
2. Check browser console for error details
3. Verify Supabase project settings allow password resets

### Issue: TypeScript error during build

**Symptoms:**
- Build fails with: `Property 'user' does not exist on type '{ session: Session; } | { session: null; }`

**Solution:**
- Fixed in commit `374d688` - `getSession()` only returns `session`, not `user`
- Use `getUser()` separately if user object is needed

## Debugging

### Console Logs

The code includes console logging for debugging:

**Login page:**
```javascript
console.log('[Password Reset] Redirect URL:', redirectTo);
console.log('[Password Reset] Make sure this URL is whitelisted in Supabase Dashboard → Authentication → URL Configuration');
```

**Reset password page:**
```javascript
console.log('[Reset Password] Hash params:', { 
  hasAccessToken: !!accessToken, 
  type,
  pathname: window.location.pathname 
});
```

### Check Redirect URL

1. Open browser DevTools → Console
2. Request a password reset
3. Look for `[Password Reset] Redirect URL: ...`
4. Verify this URL matches what's whitelisted in Supabase

### Verify Supabase Configuration

1. Go to Supabase Dashboard → Authentication → URL Configuration
2. Check **Redirect URLs** list
3. Ensure your production URL is listed: `https://your-app.vercel.app/reset-password`
4. Ensure your local URL is listed (if testing locally): `http://localhost:3000/reset-password`

## Related Files

- `app/login/page.tsx` - Password reset email sending logic
- `app/reset-password/page.tsx` - Password reset form and token handling
- `app/auth/callback/route.ts` - Auth callback handler (for email verification)
- `.env.example` - Environment variable template

## Related Documentation

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) - General Supabase setup
- [README.md](./README.md) - Project overview and setup
- [CHANGELOG.md](./CHANGELOG.md) - Recent changes and status

## History

### Fix: Password Reset Redirect Issue (Feb 2026)

**Problem:** Users clicking password reset links from email were redirected to Vercel domain root instead of `/reset-password` page.

**Root Cause:** Redirect URL not whitelisted in Supabase Dashboard.

**Solution:**
1. Updated redirect URL construction to use `NEXT_PUBLIC_APP_URL` environment variable
2. Added URL validation and error handling
3. Improved token extraction and session handling in reset-password page
4. Added console logging for debugging
5. Fixed TypeScript error with `getSession()` return type

**Commits:**
- `f325b60` - Fix password reset redirect: redirect directly to reset-password page and handle auth tokens
- `374d688` - Fix TypeScript error: getSession() doesn't return user property
- `0ca292a` - Improve password reset redirect URL handling and add debugging logs

## Checklist for New Deployments

- [ ] Set `NEXT_PUBLIC_APP_URL` in Vercel environment variables
- [ ] Whitelist redirect URL in Supabase Dashboard: `https://your-app.vercel.app/reset-password`
- [ ] Test password reset flow end-to-end
- [ ] Verify console logs show correct redirect URL
- [ ] Test with both new password setup and password reset scenarios
- [ ] Verify redirect works in production (not just localhost)
