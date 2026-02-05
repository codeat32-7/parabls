'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Compass } from 'lucide-react';
import { ChatInterface } from '@/components/chat/chat-interface';
import { CreateAccountModal } from '@/components/auth/create-account-modal';
import { ChatMessage } from '@/types';
import {
  getOrCreateSessionId,
  saveGuestSessionLocal,
  saveGuestSessionRemote,
  loadGuestSessionLocal,
  loadGuestSessionRemote,
  clearGuestSession,
  hasRequiredData,
} from '@/lib/guest-session';
import { createClient } from '@/lib/supabase/client';

const INITIAL_MESSAGE = `Hey! I'm Scout, your AI job search companion. 👋

Instead of filling out boring forms, let's just have a conversation. Tell me about yourself — where you work, what you do, what you're looking for.

I'll listen, understand, and then find jobs that actually match who you are.

Ready to start? Tell me a bit about yourself!`;

export default function HomePage() {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: INITIAL_MESSAGE,
      timestamp: new Date(),
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<Record<string, unknown>>({});
  const [showAccountModal, setShowAccountModal] = useState(false);

  // Initialize session
  useEffect(() => {
    const initSession = async () => {
      const id = getOrCreateSessionId();
      setSessionId(id);

      // Try to load existing session
      const local = loadGuestSessionLocal();
      if (local) {
        setMessages(local.conversation);
        setExtractedData(local.extractedData);
      } else {
        // Try remote
        const remote = await loadGuestSessionRemote(id);
        if (remote) {
          setMessages(remote.conversation);
          setExtractedData(remote.extractedData);
          saveGuestSessionLocal(remote);
        }
      }
    };

    initSession();
  }, []);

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
        body: JSON.stringify({ messages: apiMessages }),
      });

      let result: { success: boolean; error?: string; data?: { message?: string; extracted?: Record<string, unknown>; readyForAccount?: boolean } };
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

      const updatedExtractedData = {
        ...extractedData,
        ...extracted,
      };

      if (readyForAccount && hasRequiredData(updatedExtractedData)) {
        setShowAccountModal(true);
      }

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

  const handleCreateAccount = async (email: string, password: string, fullName: string) => {
    if (!sessionId) return;

    try {
      // Get guest session data
      const guestData = loadGuestSessionLocal();
      
      // Call API to create account and map guest session
      const response = await fetch('/api/auth/create-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          fullName,
          sessionId,
        }),
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to create account');
      }

      // Clear guest session
      clearGuestSession();

      // Sign in and redirect
      const supabase = createClient();
      await supabase.auth.signInWithPassword({ email, password });
      
      router.push('/jobs');
    } catch (error) {
      console.error('Account creation error:', error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-muted/20 flex flex-col">
      {/* Minimal Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Compass className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-semibold">ScoutOne</span>
          </div>
          <div className="text-sm text-muted-foreground">
            Your AI job scout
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

      {/* Account Creation Modal */}
      <CreateAccountModal
        open={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        onSubmit={handleCreateAccount}
        defaultEmail={extractedData.email as string}
        defaultName={extractedData.name as string}
      />
    </div>
  );
}
