'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2, ArrowRight } from 'lucide-react';
import { AIPulseAvatar } from '@/components/chat/ai-pulse-avatar';

const QUICK_ACTION_CHIPS = ["I'm a Developer", "Market Insights", "Job Matching"] as const;

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const INITIAL_MESSAGE = `Hey! I'm your parabls assistant—your AI career companion. 👋

I'm here to help you find your next great opportunity. But first, I'd like to understand your background a bit.

Let's start simple — **where do you currently work?**`;

const CONVERSATION_FLOW = [
  { field: 'currentCompany', followUp: "Nice! And what's your role there?" },
  { field: 'currentRole', followUp: "Great! What does a typical day look like for you? What kind of work do you do most often?" },
  { field: 'dailyWork', followUp: "That's helpful. What are the main technologies or skills you work with regularly?" },
  { field: 'skills', followUp: "Good to know! How many years of experience do you have in your field?" },
  { field: 'yearsExperience', followUp: "What's making you consider a change right now? (No pressure, just curious to understand what you're looking for)" },
  { field: 'reasonForChange', followUp: "I understand. What kind of roles are you interested in for your next move?" },
  { field: 'targetRoles', followUp: "Any location preferences? Like remote work, specific cities, or are you open to relocating?" },
  { field: 'locationPrefs', followUp: "What industries or sectors interest you most? For example: Fintech, SaaS, AI, DevTools..." },
  { field: 'industryPrefs', followUp: "Last question! How do you feel about company stability — prefer established companies, or are you open to startups and growth-stage companies?" },
  { field: 'riskAppetite', followUp: null },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', role: 'assistant', content: INITIAL_MESSAGE },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [profile, setProfile] = useState<Record<string, string>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    // Focus input after assistant message
    if (inputRef.current && !isLoading) {
      inputRef.current.focus();
    }
  }, [isLoading, messages]);

  const sendResponse = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const currentField = CONVERSATION_FLOW[currentStep]?.field;
    if (currentField) {
      setProfile((prev) => ({ ...prev, [currentField]: content.trim() }));
    }

    await new Promise((resolve) => setTimeout(resolve, 800));

    const nextStep = currentStep + 1;
    const nextQuestion = CONVERSATION_FLOW[currentStep]?.followUp;

    if (nextQuestion) {
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: nextQuestion,
      };
      setMessages((prev) => [...prev, assistantMessage]);
      setCurrentStep(nextStep);
    } else {
      const finalProfile = { ...profile, [currentField]: content.trim() };
      const completionMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Thanks for sharing all that! I've got a great picture of your background now.

I'm setting up your personalized job search criteria based on everything you told me.

Your resume is being drafted based on your experience at **${finalProfile.currentCompany || 'your company'}** as a **${finalProfile.currentRole || 'your role'}**.

Ready to see some opportunities? Let's go! 🚀`,
      };
      setMessages((prev) => [...prev, completionMessage]);
      setProfile(finalProfile);

      setTimeout(() => {
        router.push('/jobs');
      }, 3000);
    }

    setIsLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResponse(input.trim());
  };

  const handleChipClick = (label: string) => {
    if (isLoading) return;
    sendResponse(label);
  };

  const showQuickChips = messages.length <= 2;

  const progress = Math.min(((currentStep + 1) / CONVERSATION_FLOW.length) * 100, 100);
  const totalSteps = CONVERSATION_FLOW.length;
  const stepLabel = currentStep < totalSteps ? `Step ${currentStep + 1} of ${totalSteps}` : 'Complete';
  const isComplete = currentStep >= totalSteps;

  return (
    <div className="min-h-screen" style={{ background: 'radial-gradient(circle at top right, #111827, #000000)' }}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-white/5 backdrop-blur-[20px]">
        <div className="container max-w-2xl mx-auto flex h-16 flex-col justify-center gap-2 px-4">
          <div className="flex items-center justify-between">
            <span className="text-xl font-semibold text-white">parabls</span>
            <span className="text-sm text-white/70">{stepLabel}</span>
          </div>
          <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-teal-400 to-indigo-600 transition-all duration-500 rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </header>

      {/* Chat Container */}
      <main className="container max-w-2xl mx-auto px-4 pt-24 pb-32">
        <ScrollArea className="h-[calc(100vh-12rem)]" ref={scrollRef}>
          <div className="space-y-6 p-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-3 ${
                  message.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                {message.role === 'assistant' ? (
                  <AIPulseAvatar />
                ) : (
                  <Avatar className="h-9 w-9 shrink-0 ring-2 ring-white/10">
                    <AvatarFallback className="bg-white/10 text-white">
                      U
                    </AvatarFallback>
                  </Avatar>
                )}
                <div
                  className={`max-w-[85%] rounded-3xl px-5 py-3.5 ${
                    message.role === 'user'
                      ? 'bg-teal-500/20 border border-white/10 text-white'
                      : 'bg-white/5 backdrop-blur-[20px] border border-white/10 text-white'
                  }`}
                >
                  <div className="text-sm whitespace-pre-wrap [&_strong]:font-semibold [&_strong]:text-white">
                    {message.content.split(/(\*\*.*?\*\*)/g).map((part, i) =>
                      part.startsWith('**') && part.endsWith('**')
                        ? <strong key={i}>{part.slice(2, -2)}</strong>
                        : <span key={i}>{part}</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3">
                <AIPulseAvatar />
                <div className="rounded-3xl bg-white/5 backdrop-blur-[20px] border border-white/10 px-5 py-3.5">
                  <div className="flex items-center gap-2 text-white/70">
                    <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Input Area or Completion CTA */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-white/10 bg-white/5 backdrop-blur-[20px] px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="container max-w-2xl mx-auto">
          {isComplete ? (
            <div className="flex flex-col items-center gap-3">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-11 bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90"
                onClick={() => router.push('/jobs')}
              >
                Go to jobs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <p className="text-xs text-white/60">Taking you there automatically in a few seconds...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {showQuickChips && (
                <div className="flex flex-wrap gap-2 pb-2">
                  {QUICK_ACTION_CHIPS.map((label) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => handleChipClick(label)}
                      disabled={isLoading}
                      className="rounded-full px-4 py-2 text-sm bg-white/5 border border-white/10 text-white/90 hover:bg-white/10 transition-colors disabled:opacity-50"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex gap-2 rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-2">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your response..."
                  disabled={isLoading}
                  className="flex-1 min-h-11 py-3 bg-black/40 border-white/10 text-white placeholder:text-white/50 focus-visible:ring-teal-500/50 rounded-xl"
                  autoComplete="off"
                />
                <Button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="min-h-11 min-w-11 shrink-0 rounded-xl bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 hover:opacity-90 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-white/60 mt-2 text-center">
                Your responses help personalize your job search. Everything stays private.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
