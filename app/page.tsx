'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Loader2 } from 'lucide-react';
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
  hasRequiredData,
  hasMandatorySearchData,
} from '@/lib/guest-session';
import { createClient } from '@/lib/supabase/client';
import { ALLOWED_CHAT_MODELS } from '@/lib/ai/gemini';

const CHAT_MODEL_STORAGE_KEY = 'parablr_chat_model';

/** Max conversation length to control onboarding cost (user + assistant messages). ~12 exchanges. */
const MAX_ONBOARDING_MESSAGES = 24;

const INITIAL_MESSAGE = `Hey! I'm your parablr assistant—your AI job search companion. 👋

Instead of filling out boring forms, let's just have a conversation. Tell me about yourself — where you work, what you do, what you're looking for.

I'll listen, understand, and then find jobs that actually match who you are.

Ready to start? Tell me a bit about yourself!`;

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

  // Check if user is already logged in; clear stuck "Setting up..." overlay when we landed with ?redirect= but are not signed in
  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        router.push('/jobs');
        return;
      }
      const redirectParam = searchParams.get('redirect');
      if (redirectParam) {
        setIsRedirectingToPlatform(false);
        setIsCreatingAccount(false);
        setAccountError('We couldn’t sign you in. Please try again or sign in below.');
      }
    };
    checkAuth();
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

    try {
      const apiMessages = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, model: chatModel }),
      });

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
      await saveGuestSessionRemote(sessionId, finalMessages, updatedExtractedData);

      // Cost control: cap onboarding length — show loading then redirect
      if (finalMessages.length >= MAX_ONBOARDING_MESSAGES) {
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:24msg-cap',message:'24-message cap hit, redirecting to /jobs',data:{finalCount:finalMessages.length},timestamp:Date.now(),hypothesisId:'H1'})}).catch(()=>{});
        // #endregion
        console.log('[parablr] 24-message cap hit, redirecting to /jobs', { finalCount: finalMessages.length });
        setIsRedirectingToPlatform(true);
        setTimeout(() => {
          router.push('/jobs');
          router.refresh();
        }, 1500);
      }

      // Create account only after we have full onboarding (all questions answered). Never push to login mid-flow.
      const hasFullOnboarding =
        hasRequiredData(updatedExtractedData) && hasMandatorySearchData(updatedExtractedData);
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:create-account-decision',message:'Create account decision',data:{readyForAccount,hasFullOnboarding,isCreatingAccount,willCallCreateAccount:!!(readyForAccount&&hasFullOnboarding&&!isCreatingAccount)},timestamp:Date.now(),hypothesisId:'H1'})}).catch(()=>{});
      // #endregion
      console.log('[parablr] create-account decision', { readyForAccount, hasFullOnboarding, isCreatingAccount, willCall: !!(readyForAccount && hasFullOnboarding && !isCreatingAccount) });
      if (readyForAccount && hasFullOnboarding && !isCreatingAccount) {
        setAccountError(null);
        setIsCreatingAccount(true);
        handleCreateAccountSilently(updatedExtractedData.email as string, updatedExtractedData.name as string).then((success) => {
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:create-account-then',message:'Create account silent result',data:{success},timestamp:Date.now(),hypothesisId:'H3,H5'})}).catch(()=>{});
          // #endregion
          console.log('[parablr] create-account done', { success });
          if (success) {
            setIsRedirectingToPlatform(true);
            setTimeout(() => {
              router.push('/jobs');
              router.refresh();
            }, 1200);
          }
        });
      }
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Please try again.';
      const friendly =
        raw.includes('Rate limit') || raw.includes('429') || raw.includes('quota')
          ? 'Rate limit reached. Please try again in a minute.'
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

  // Silent account creation - returns true only when account was created and user signed in
  const handleCreateAccountSilently = async (email: string, fullName: string): Promise<boolean> => {
    if (!sessionId) {
      console.error('Session ID is required');
      setIsCreatingAccount(false);
      return false;
    }

    try {
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:create-account-request',message:'Calling create-account API',data:{sessionIdPrefix:sessionId.slice(0,12)},timestamp:Date.now(),hypothesisId:'H2,H4'})}).catch(()=>{});
      // #endregion
      console.log('[parablr] calling create-account API', { sessionIdPrefix: sessionId.slice(0, 12) });
      const response = await fetch('/api/auth/create-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          fullName,
          sessionId,
        }),
      });

      const data = await response.json();

      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:create-account-response',message:'Create-account API response',data:{success:data.success,error:data.error,status:response.status},timestamp:Date.now(),hypothesisId:'H2,H4'})}).catch(()=>{});
      // #endregion
      console.log('[parablr] create-account response', { success: data.success, error: data.error, status: response.status });

      if (!data.success) {
        const msg = data.error || 'Account creation failed.';
        console.error('Account creation failed:', msg);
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
          // #region agent log
          fetch('http://127.0.0.1:7242/ingest/21c324d5-2414-46ae-98c7-51ee072e2e49',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'app/page.tsx:signin-result',message:'signInWithPassword result',data:{signedIn:!signInError,signInErrorMsg:signInError?.message||null},timestamp:Date.now(),hypothesisId:'H3'})}).catch(()=>{});
          // #endregion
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
      const msg = error instanceof Error ? error.message : 'Account creation failed. Please try again.';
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
          isLoading={isLoading}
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
