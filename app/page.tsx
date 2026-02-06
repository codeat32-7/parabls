'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Compass, Loader2 } from 'lucide-react';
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
import { VaultHero } from '@/components/landing/vault-hero';

const CHAT_MODEL_STORAGE_KEY = 'scoutone_chat_model';

/** Max conversation length to control onboarding cost (user + assistant messages). ~12 exchanges. */
const MAX_ONBOARDING_MESSAGES = 24;

const INITIAL_MESSAGE = `Hey! I'm Scout, your AI job search companion. 👋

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
  if (!first || first.role !== 'assistant' || !first.content.includes('Scout')) {
    return [INITIAL_ASSISTANT_MESSAGE, ...cleaned];
  }
  return cleaned;
}

export default function HomePage() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_ASSISTANT_MESSAGE]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<Record<string, unknown>>({});
  const [isCreatingAccount, setIsCreatingAccount] = useState(false);
  const [isRedirectingToPlatform, setIsRedirectingToPlatform] = useState(false);
  const [chatModel, setChatModel] = useState<string>(ALLOWED_CHAT_MODELS[0].id);
  const chatSectionRef = useRef<HTMLDivElement>(null);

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
    const newId = getOrCreateSessionId();
    setSessionId(newId);
  };

  // Check if user is already logged in
  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        router.push('/jobs');
      }
    };
    checkAuth();
  }, [router]);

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

      const { message: aiResponse, extracted = {}, readyForAccount, suggestions } = result.data ?? {};
      const messageText = typeof aiResponse === 'string' ? aiResponse : (aiResponse ? String(aiResponse) : "I didn't get a clear reply. Please try again.");

      // Merge extracted data with suggestions
      const updatedExtractedData: Record<string, unknown> = {
        ...extractedData,
        ...extracted,
        // Apply suggestions if user hasn't provided the data yet
        ...(suggestions?.targetRoles && !extracted.targetRoles && !extractedData.targetRoles ? { targetRoles: suggestions.targetRoles } : {}),
        ...(suggestions?.dailyWork && !extracted.dailyWork && !extractedData.dailyWork ? { dailyWork: suggestions.dailyWork } : {}),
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
        setIsRedirectingToPlatform(true);
        setTimeout(() => {
          router.push('/jobs');
          router.refresh();
        }, 1500);
      }

      // Auto-create account silently when ready (no modal)
      if (readyForAccount && hasRequiredData(updatedExtractedData) && !isCreatingAccount) {
        setIsCreatingAccount(true);
        // Create account in background, continue conversation
        handleCreateAccountSilently(updatedExtractedData.email as string, updatedExtractedData.name as string).then(() => {
          // After account creation, if we have mandatory search data show loading and redirect
          if (hasMandatorySearchData(updatedExtractedData)) {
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

  // Silent account creation - continues conversation, doesn't redirect immediately
  const handleCreateAccountSilently = async (email: string, fullName: string): Promise<void> => {
    if (!sessionId) {
      console.error('Session ID is required');
      setIsCreatingAccount(false);
      return;
    }

    try {
      // Call API to create account and map guest session (password will be auto-generated)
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

      if (!data.success) {
        console.error('Account creation failed:', data.error);
        setIsCreatingAccount(false);
        return;
      }

      // Sign in with auto-generated password silently
      try {
        const supabase = createClient();
        const temporaryPassword = data.data?.temporaryPassword;
        
        if (temporaryPassword) {
          const { error: signInError } = await supabase.auth.signInWithPassword({ 
            email, 
            password: temporaryPassword 
          });
          
          if (!signInError) {
            // Successfully signed in - store creation time for verification reminder
            if (data.data?.user?.id) {
              localStorage.setItem(`user_created_at_${data.data.user.id}`, new Date().toISOString());
            }
            // Don't redirect yet - let conversation continue
            // User will be redirected to /jobs when they navigate or after collecting mandatory data
          }
        }
      } catch (signInErr) {
        console.error('Sign in error:', signInErr);
      }
      
      // Clear guest session but keep conversation going
      clearGuestSession();
      setIsCreatingAccount(false);
    } catch (error) {
      console.error('Account creation error:', error);
      setIsCreatingAccount(false);
    }
  };

  // Legacy function kept for modal (though modal is now removed)
  const handleCreateAccount = async (email: string, fullName: string) => {
    await handleCreateAccountSilently(email, fullName);
    // After silent creation, redirect if we have mandatory search data
    if (hasMandatorySearchData(extractedData)) {
      router.push('/jobs');
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20 flex flex-col relative">
      {/* Full-screen loading when redirecting to platform */}
      {isRedirectingToPlatform && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background/95 backdrop-blur-sm">
          <Loader2 className="h-10 w-10 animate-spin text-primary" aria-hidden />
          <p className="text-lg font-medium text-foreground">Setting up your account...</p>
          <p className="text-sm text-muted-foreground">Taking you to your dashboard</p>
        </div>
      )}

      {/* Minimal Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Compass className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold">ScoutOne</span>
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

      {/* Landing hero: vault + CTA */}
      <VaultHero onStart={() => chatSectionRef.current?.scrollIntoView({ behavior: 'smooth' })} />

      {/* Chat Interface */}
      <div ref={chatSectionRef} className="flex-1 flex flex-col max-w-5xl mx-auto w-full scroll-mt-4">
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
