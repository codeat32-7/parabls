'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ChatInterface } from '@/components/chat/chat-interface';
import { ChatMessage } from '@/types';
import {
  getOrCreateSessionId,
  saveGuestSessionLocal,
  saveGuestSessionRemote,
  loadGuestSessionLocal,
  loadGuestSessionRemote,
  clearGuestSession,
  deleteGuestSessionRemote,
  hasMinimalDataForAccount,
} from '@/lib/guest-session';
import { createClient } from '@/lib/supabase/client';
import { ALLOWED_CHAT_MODELS } from '@/lib/ai/gemini';

const CHAT_MODEL_STORAGE_KEY = 'parablr_chat_model';

/** Max conversation length to control onboarding cost (user + assistant messages). ~12 exchanges. */
const MAX_ONBOARDING_MESSAGES = 24;

const INITIAL_MESSAGE = `Hey! I'm your parablr assistant—your AI job search companion. 👋

Instead of filling out boring forms, let's just have a conversation. I'll need your name and email to set up your account, and then tell me about yourself — where you work, what you do, what you're looking for.

I'll listen, understand, and then find jobs that actually match who you are.

Ready to start? What's your name?`;

const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: '1',
  role: 'assistant',
  content: INITIAL_MESSAGE,
  timestamp: new Date(),
};

function sanitizeConversation(messages: ChatMessage[]): ChatMessage[] {
  if (!messages?.length) return [INITIAL_ASSISTANT_MESSAGE];
  const cleaned = messages.map((msg) => {
    const content = typeof msg.content === 'string' ? msg.content : String(msg.content ?? '');
    if (msg.role !== 'assistant') return { ...msg, content };
    if (content.includes('Gemini API error') || (content.includes('429') && content.includes('"error"'))) {
      return { ...msg, content: 'Something went wrong. Please try again.' };
    }
    if (content.includes('```json') && content.includes('readyForAccount')) {
      const match = content.match(/"message"\s*:\s*"((?:[^"\\]|\\.)*)"/);
      const clean = match?.[1]?.replace(/\\n/g, '\n').replace(/\\"/g, '"') ?? 'Something went wrong. Please try again.';
      return { ...msg, content: clean };
    }
    return { ...msg, content };
  });
  const first = cleaned[0];
  if (!first || first.role !== 'assistant' || !first.content.includes('parablr')) {
    return [INITIAL_ASSISTANT_MESSAGE, ...cleaned];
  }
  return cleaned;
}

function HomePageContent() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<Record<string, unknown>>({});
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isRedirectingToPlatform, setIsRedirectingToPlatform] = useState(false);
  const [redirectStuck, setRedirectStuck] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);
  const [chatModel, setChatModel] = useState<string>(ALLOWED_CHAT_MODELS[0].id);
  const searchParams = useSearchParams();

  // Sync chat model from localStorage (avoids hydration mismatch)
  useEffect(() => {
    const stored = localStorage.getItem(CHAT_MODEL_STORAGE_KEY);
    if (stored && ALLOWED_CHAT_MODELS.some((m) => m.id === stored)) setChatModel(stored);
  }, []);

  // Initialize session
  useEffect(() => {
    const initSession = async () => {
      const id = getOrCreateSessionId();
      setSessionId(id);

      const local = loadGuestSessionLocal();
      if (local?.conversation?.length) {
        setMessages(sanitizeConversation(local.conversation));
        setExtractedData(local.extractedData ?? {});
        return;
      }
      const remote = await loadGuestSessionRemote(id);
      if (remote?.conversation?.length) {
        const sanitized = sanitizeConversation(remote.conversation);
        setMessages(sanitized);
        setExtractedData(remote.extractedData ?? {});
        saveGuestSessionLocal({ sessionId: id, conversation: sanitized, extractedData: remote.extractedData ?? {} });
      }
    };

    initSession();
  }, []);

  const handleStartNewConversation = async () => {
    const oldSessionId = sessionId;
    if (oldSessionId) await deleteGuestSessionRemote(oldSessionId);
    clearGuestSession();
    setMessages([INITIAL_ASSISTANT_MESSAGE]);
    setExtractedData({});
    setIsCreatingAccount(false);
    setAccountError(null);
    const newId = getOrCreateSessionId();
    setSessionId(newId);
  };

  // If we're stuck on "Setting up your account" for too long, show a way out
  useEffect(() => {
    if (!isRedirectingToPlatform) {
      setRedirectStuck(false);
      return;
    }
    const t = setTimeout(() => setRedirectStuck(true), 15_000);
    return () => clearTimeout(t);
  }, [isRedirectingToPlatform]);

  // Check if user is already logged in; clear stuck "Setting up..." overlay when we landed with ?redirect= but are not signed in
  useEffect(() => {
    const redirectParam = searchParams.get('redirect');
    const timeoutMs = 5000;
    const timeoutId = redirectParam
      ? setTimeout(() => {
          setIsRedirectingToPlatform(false);
          setIsCreatingAccount(false);
          setAccountError('Taking longer than usual. Try signing in below or refresh the page.');
        }, timeoutMs)
      : undefined;

    const checkAuth = async () => {
      const supabase = createClient();
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          if (timeoutId) clearTimeout(timeoutId);
          window.location.href = redirectParam && redirectParam.startsWith('/') ? redirectParam : '/jobs';
          return;
        }
        if (redirectParam) {
          if (timeoutId) clearTimeout(timeoutId);
          setIsRedirectingToPlatform(false);
          setIsCreatingAccount(false);
          setAccountError('We couldn’t sign you in. Please try again or sign in below.');
        }
      } catch {
        if (redirectParam) {
          if (timeoutId) clearTimeout(timeoutId);
          setIsRedirectingToPlatform(false);
          setIsCreatingAccount(false);
          setAccountError('We couldn’t sign you in. Please try again or sign in below.');
        }
      }
    };
    checkAuth();
    return () => { if (timeoutId) clearTimeout(timeoutId); };
  }, [router, searchParams]);

  const handleSendMessage = async (content: string) => {
    if (!sessionId) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setIsLoading(true);

    const CHAT_TIMEOUT_MS = 50_000;

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const chatController = new AbortController();
      const chatTimeoutId = setTimeout(() => chatController.abort(), CHAT_TIMEOUT_MS);

      let response: Response;
      try {
        response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, model: chatModel }),
          signal: chatController.signal,
        });
      } finally {
        clearTimeout(chatTimeoutId);
      }

      let result: { success: boolean; error?: string; data?: { message?: string; extracted?: Record<string, unknown>; readyForAccount?: boolean; suggestions?: { targetRoles?: string[]; dailyWork?: string } } };
      try {
        result = await response.json();
      } catch {
        throw new Error(response.ok ? 'Invalid response from server' : 'Something went wrong. Please try again.');
      }

      if (!response.ok || !result.success) {
        throw new Error(result?.error || 'Something went wrong. Please try again.');
      }

      const { message: aiResponse, extracted = {}, readyForAccount } = result.data ?? {};
      const messageText = typeof aiResponse === 'string' ? aiResponse : (aiResponse ? String(aiResponse) : "I didn't get a clear reply. Please try again.");

      // Only merge what was actually extracted from the user (no suggestions).
      // Suggestions are for display only — we don't redirect until the user has answered.
      const updatedExtractedData: Record<string, unknown> = {
        ...extractedData,
        ...extracted,
      };

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: messageText,
        timestamp: new Date(),
      };

      const finalMessages = [...newMessages, assistantMessage];
      setMessages(finalMessages);
      setExtractedData(updatedExtractedData);

      const sessionData = {
        sessionId,
        conversation: finalMessages,
        extractedData: updatedExtractedData,
      };
      saveGuestSessionLocal(sessionData);
      try {
        await saveGuestSessionRemote(sessionId, finalMessages, updatedExtractedData);
      } catch (saveErr) {
        setMessages((prev) => [...prev, { id: `msg-${Date.now() + 1}`, role: 'assistant', content: saveErr instanceof Error ? saveErr.message : 'Failed to save. Please try again.', timestamp: new Date() }]);
        setIsLoading(false);
        return;
      }

      // Short delay so DB write is visible to create-account (serverless / replication)
      await new Promise((r) => setTimeout(r, 400));

      // Cost control: cap onboarding length — show loading then redirect
      if (finalMessages.length >= MAX_ONBOARDING_MESSAGES) {
        console.log('[parablr] 24-message cap hit, redirecting to /jobs', { finalCount: finalMessages.length });
        setIsRedirectingToPlatform(true);
        setTimeout(() => {
          router.push('/jobs');
          router.refresh();
        }, 1500);
      }

      // Create account when we have at least name + email and (AI says ready OR client fallback: name+email+role/company/targets and enough messages).
      const rawEmail = String(updatedExtractedData.email ?? '').trim().replace(/\s+/g, '');
      const rawName = String(updatedExtractedData.name ?? '').trim();
      const email = rawEmail;
      const fullName = rawName || 'User';
      const canCreateAccount = hasMinimalDataForAccount(updatedExtractedData) && email.includes('@') && fullName.length > 0;
      const hasRoleOrCompanyOrTargets =
        !!(updatedExtractedData.currentRole || updatedExtractedData.currentCompany ||
          (Array.isArray(updatedExtractedData.targetRoles) && updatedExtractedData.targetRoles.length > 0));
      const clientFallback =
        canCreateAccount &&
        hasRoleOrCompanyOrTargets &&
        finalMessages.length >= 6 &&
        !readyForAccount;
      const shouldCreateAccount = canCreateAccount && (readyForAccount || clientFallback) && !isCreatingAccount;
      console.log('[parablr] create-account decision', {
        readyForAccount,
        canCreateAccount,
        clientFallback,
        isCreatingAccount,
        willCall: shouldCreateAccount,
      });
      if (shouldCreateAccount) {
        setAccountError(null);
        setIsCreatingAccount(true);
        try {
          await fetch('/api/onboarding/log', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sessionId,
              eventType: 'client_ready_for_account',
              payload: { hasName: !!fullName, hasEmail: !!email },
            }),
          });
        } catch (logErr) {
          console.warn('[parablr] onboarding log failed', logErr);
        }
        handleCreateAccountSilently(email, fullName, { conversation: finalMessages, extractedData: updatedExtractedData })
          .then((success) => {
            console.log('[parablr] create-account done', { success });
            if (success) {
              setIsRedirectingToPlatform(true);
              setTimeout(() => {
                window.location.href = '/jobs?welcome=1';
              }, 500);
            }
          })
          .catch((err) => {
            console.error('[parablr] create-account promise rejected', err);
            setIsCreatingAccount(false);
            setAccountError(err instanceof Error ? err.message : 'Account creation failed. Please try again.');
          });
      }
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const raw = isAbort
        ? 'The request took too long. Please try again.'
        : err instanceof Error
          ? err.message
          : 'Please try again.';
      const friendly =
        raw.includes('Rate limit') || raw.includes('429') || raw.includes('quota')
          ? 'Rate limit reached. Please try again in a minute.'
          : raw.includes('unavailable')
            ? 'AI is temporarily unavailable. Please try again in a moment.'
            : raw.length > 200
              ? 'Something went wrong. Please try again.'
              : raw;
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: `Sorry, I had a small hiccup. ${friendly}`,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const CREATE_ACCOUNT_TIMEOUT_MS = 28_000;

  // Silent account creation - returns true only when account was created and user signed in.
  // If sessionPayload is provided and API returns 404, re-saves session and retries once.
  const handleCreateAccountSilently = async (
    email: string,
    fullName: string,
    sessionPayload?: { conversation: ChatMessage[]; extractedData: Record<string, unknown> }
  ): Promise<boolean> => {
    if (!sessionId) {
      console.error('Session ID is required');
      setIsCreatingAccount(false);
      return false;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CREATE_ACCOUNT_TIMEOUT_MS);

    const doCreate = async (): Promise<Response> => {
      return fetch('/api/auth/create-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullName, sessionId }),
        signal: controller.signal,
      });
    };

    try {
      console.log('[parablr] calling create-account API', { sessionIdPrefix: sessionId.slice(0, 12) });
      let response = await doCreate();
      clearTimeout(timeoutId);

      // On 404, re-save guest session and retry once if we have payload
      if (response.status === 404 && sessionPayload) {
        console.log('[parablr] create-account 404, re-saving session and retrying once');
        setAccountError('One moment, retrying...');
        try {
          await saveGuestSessionRemote(sessionId, sessionPayload.conversation, sessionPayload.extractedData);
          await new Promise((r) => setTimeout(r, 600));
          response = await doCreate();
        } catch (retryErr) {
          console.error('Retry save failed', retryErr);
          setAccountError("We couldn't find your conversation. Send another message or refresh and try again.");
          setIsCreatingAccount(false);
          return false;
        }
      }

      const data = await response.json();
      console.log('[parablr] create-account response', { success: data.success, error: data.error, status: response.status });

      if (!data.success) {
        const raw = data.error || 'Account creation failed.';
        const isSessionNotFound = response.status === 404 || /session not found|expired/i.test(String(raw));
        const isAlreadyRegistered = /already registered|already exists|user already/i.test(String(raw));
        const msg = isSessionNotFound
          ? "We couldn't find your conversation. Please try again in a moment—send another message or refresh the page and try again."
          : isAlreadyRegistered
            ? 'An account with this email already exists. Please sign in below.'
            : raw;
        console.error('Account creation failed:', raw);
        setAccountError(msg);
        setIsCreatingAccount(false);
        return false;
      }

      let signedIn = false;
      try {
        const supabase = createClient();
        const temporaryPassword = data.data?.temporaryPassword;
        if (temporaryPassword) {
          const { error: signInError } = await supabase.auth.signInWithPassword({ email, password: temporaryPassword });
          console.log('[parablr] signInWithPassword', { signedIn: !signInError, error: signInError?.message ?? null });
          if (!signInError) {
            signedIn = true;
            if (data.data?.user?.id) {
              localStorage.setItem(`user_created_at_${data.data.user.id}`, new Date().toISOString());
            }
          }
        }
      } catch (signInErr) {
        console.error('Sign in error:', signInErr);
        setAccountError('Account was created but we couldn’t sign you in. Try signing in with your email below.');
      }

      clearGuestSession();
      setIsCreatingAccount(false);
      return signedIn;
    } catch (error) {
      clearTimeout(timeoutId);
      const isAbort = error instanceof Error && error.name === 'AbortError';
      const msg = isAbort
        ? 'Creating your account is taking longer than usual. Please try again or use Sign In below.'
        : error instanceof Error
          ? error.message
          : 'Account creation failed. Please try again.';
      console.error('Account creation error:', error);
      setAccountError(msg);
      setIsCreatingAccount(false);
      return false;
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url(/background.png)' }}
    >
      {/* Full-screen loading when redirecting to platform */}
      {isRedirectingToPlatform && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background/95 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
          <p className="text-lg font-medium text-foreground">Setting up your account...</p>
          <p className="text-sm text-muted-foreground">Taking you to your dashboard</p>
          <div className="mt-4 flex flex-col items-center gap-2">
            <p className="text-xs text-muted-foreground">If you’re not redirected in a few seconds:</p>
            <Button
              variant="default"
              onClick={() => { setRedirectStuck(false); setAccountError(null); window.location.href = '/jobs?welcome=1'; }}
            >
              Go to dashboard
            </Button>
          </div>
          {redirectStuck && (
            <button
              type="button"
              onClick={() => { setIsRedirectingToPlatform(false); setRedirectStuck(false); }}
              className="text-sm text-muted-foreground underline underline-offset-2 mt-2"
            >
              Stay on this page
            </button>
          )}
        </div>
      )}

      {/* Creating account indicator (so user knows why they're waiting) */}
      {isCreatingAccount && !isRedirectingToPlatform && (
        <div className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-primary/20 bg-primary/5 px-4 py-2 text-sm text-foreground">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden />
          <span>Creating your account…</span>
        </div>
      )}

      {/* Account error banner (e.g. after failed sign-in or redirect back) */}
      {accountError && (
        <div className="sticky top-0 z-50 flex items-center justify-between gap-4 border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          <span>{accountError}</span>
          <button
            type="button"
            onClick={() => setAccountError(null)}
            className="shrink-0 rounded px-2 py-1 text-amber-700 hover:bg-amber-100"
            aria-label="Dismiss"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Minimal Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/parablr-logo.png" alt="parablr" width={32} height={32} className="h-8 w-8 object-contain" />
            <span className="text-lg font-semibold">parablr</span>
          </div>
          <div className="flex items-center gap-3">
            <label htmlFor="chat-model" className="text-sm text-muted-foreground sr-only">
              AI model
            </label>
            <select
              id="chat-model"
              value={chatModel}
              onChange={(e) => {
                const id = e.target.value;
                if (ALLOWED_CHAT_MODELS.some((m) => m.id === id)) {
                  setChatModel(id);
                  localStorage.setItem(CHAT_MODEL_STORAGE_KEY, id);
                }
              }}
              className="text-sm rounded-md border border-input bg-background px-2 py-1.5 text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ALLOWED_CHAT_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleStartNewConversation}
              className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              Start new conversation
            </button>
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2"
            >
              Sign In
            </button>
            <span className="text-sm text-muted-foreground">Your AI job scout</span>
          </div>
        </div>
      </header>

      {/* Chat Interface */}
      <div className="flex-1 flex flex-col max-w-5xl mx-auto w-full">
        <ChatInterface
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading || isCreatingAccount}
          disabled={isCreatingAccount}
        />
      </div>

      {/* Account creation happens silently in background - no modal */}
    </div>
  );
}

/** Minimal fallback while search params are resolved (fixes prerender / useSearchParams). */
function HomePageFallback() {
  return (
    <div
      className="min-h-screen flex flex-col relative bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: 'url(/background.png)' }}
    >
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <Image src="/parablr-logo.png" alt="parablr" width={32} height={32} className="h-8 w-8 object-contain" />
            <span className="text-lg font-semibold">parablr</span>
          </div>
        </div>
      </header>
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" aria-hidden />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageFallback />}>
      <HomePageContent />
    </Suspense>
  );
}
