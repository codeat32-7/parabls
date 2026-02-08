'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2, ArrowRight } from 'lucide-react';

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    // Store the response in profile
    const currentField = CONVERSATION_FLOW[currentStep]?.field;
    if (currentField) {
      setProfile((prev) => ({ ...prev, [currentField]: input.trim() }));
    }

    // Simulate AI thinking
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
      // Onboarding complete - use latest profile state
      const finalProfile = { ...profile, [currentField]: input.trim() };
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

      // Redirect after a delay
      setTimeout(() => {
        router.push('/jobs');
      }, 3000);
    }

    setIsLoading(false);
  };

  const progress = Math.min(((currentStep + 1) / CONVERSATION_FLOW.length) * 100, 100);
  const totalSteps = CONVERSATION_FLOW.length;
  const stepLabel = currentStep < totalSteps ? `Step ${currentStep + 1} of ${totalSteps}` : 'Complete';
  const isComplete = currentStep >= totalSteps;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container max-w-2xl mx-auto flex h-16 flex-col justify-center gap-2 px-4">
          <div className="flex items-center justify-between">
            <span className="text-xl font-semibold">parabls</span>
            <span className="text-sm text-muted-foreground">{stepLabel}</span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 rounded-full"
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
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className={
                    message.role === 'assistant' 
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted'
                  }>
                    {message.role === 'assistant' ? 'S' : 'U'}
                  </AvatarFallback>
                </Avatar>
                <Card className={`max-w-[85%] p-4 ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-card'
                }`}>
                  <div className="text-sm whitespace-pre-wrap [&_strong]:font-semibold">
                    {message.content.split(/(\*\*.*?\*\*)/g).map((part, i) => 
                      part.startsWith('**') && part.endsWith('**') 
                        ? <strong key={i}>{part.slice(2, -2)}</strong> 
                        : <span key={i}>{part}</span>
                    )}
                  </div>
                </Card>
              </div>
            ))}
            {isLoading && (
              <div className="flex gap-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    S
                  </AvatarFallback>
                </Avatar>
                <Card className="p-4 bg-card">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="text-sm">Thinking...</span>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* Input Area or Completion CTA */}
      <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="container max-w-2xl mx-auto">
          {isComplete ? (
            <div className="flex flex-col items-center gap-3">
              <Button
                size="lg"
                className="w-full sm:w-auto min-h-11"
                onClick={() => router.push('/jobs')}
              >
                Go to jobs
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
              <p className="text-xs text-muted-foreground">Taking you there automatically in a few seconds...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Type your response..."
                  disabled={isLoading}
                  className="flex-1 min-h-11 py-3"
                  autoComplete="off"
                />
                <Button type="submit" disabled={isLoading || !input.trim()} className="min-h-11 min-w-11 shrink-0">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Your responses help personalize your job search. Everything stays private.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
