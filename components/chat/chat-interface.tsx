'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Send, Loader2, Mic } from 'lucide-react';
import { ChatMessage } from '@/types';
import { AIPulseAvatar } from '@/components/chat/ai-pulse-avatar';

const QUICK_ACTION_CHIPS = ["I'm a Developer", "Market Insights", "Job Matching"] as const;

// Web Speech API types (not in all TS libs)
interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): { transcript: string };
  0: { transcript: string };
}
interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}
interface SpeechRecognitionEvent {
  readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}
declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  }
}

interface ChatInterfaceProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => Promise<void>;
  isLoading?: boolean;
  disabled?: boolean;
}

export function ChatInterface({
  messages,
  onSendMessage,
  isLoading = false,
  disabled = false,
}: ChatInterfaceProps) {
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const scrollBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const supported =
      typeof window !== 'undefined' &&
      !!(window.SpeechRecognition || window.webkitSpeechRecognition);
    const id = setTimeout(() => setSpeechSupported(supported), 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    scrollBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (!isLoading && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isLoading]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  const toggleDictate = useCallback(() => {
    if (!speechSupported) return;
    if (isListening) {
      stopListening();
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.onresult = (e) => {
      const last = e.results[e.results.length - 1];
      if (last?.isFinal) {
        const transcript = last.item(0).transcript.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      }
    };
    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognition.onerror = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }, [speechSupported, isListening, stopListening]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || disabled) return;

    const message = input.trim();
    setInput('');
    await onSendMessage(message);
  };

  const handleChipClick = (label: string) => {
    if (isLoading || disabled) return;
    onSendMessage(label);
  };

  const showQuickChips = messages.length <= 2;

  return (
    <div className="flex flex-col h-full min-h-0 w-full">
      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0 px-3 sm:px-4">
        <div className="space-y-4 sm:space-y-6 py-4 sm:py-6 max-w-3xl mx-auto w-full">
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
                className={`max-w-[90%] sm:max-w-[85%] ${
                  message.role === 'user'
                    ? 'rounded-2xl px-5 py-3.5 bg-teal-500/20 border border-white/10 text-white shadow-md'
                    : 'rounded-3xl px-5 py-3.5 bg-white/5 backdrop-blur-[20px] border border-white/10 text-white'
                }`}
              >
                <div className="text-sm whitespace-pre-wrap [&_strong]:font-semibold [&_strong]:text-white">
                  {message.content.split(/(\*\*.*?\*\*)/g).map((part, i) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={i}>{part.slice(2, -2)}</strong>
                    ) : (
                      <span key={i}>{part}</span>
                    )
                  )}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3">
              <AIPulseAvatar />
              <div className="rounded-3xl bg-white/5 backdrop-blur-[20px] border border-white/10 px-5 py-3.5 shadow-sm">
                <div className="flex items-center gap-2 text-white/70">
                  <Loader2 className="h-4 w-4 animate-spin text-teal-400" />
                  <span className="text-sm">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={scrollBottomRef} aria-hidden />
        </div>
      </ScrollArea>

      {/* Input */}
      <div className="p-3 sm:p-4 w-full shrink-0">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto w-full">
          {showQuickChips && (
            <div className="flex flex-wrap gap-1.5 sm:gap-2 pb-2">
              {QUICK_ACTION_CHIPS.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleChipClick(label)}
                  disabled={isLoading || disabled}
                  className="rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm bg-white/5 border border-white/10 text-white/90 hover:bg-white/10 transition-colors disabled:opacity-50"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-1.5 sm:gap-2 rounded-xl sm:rounded-2xl bg-white/5 backdrop-blur-[20px] border border-white/10 p-1.5 sm:p-2 focus-within:ring-2 focus-within:ring-teal-500/50 focus-within:ring-offset-2 focus-within:ring-offset-transparent min-w-0">
            {speechSupported && (
              <Button
                type="button"
                variant={isListening ? 'destructive' : 'outline'}
                size="icon"
                onClick={toggleDictate}
                disabled={isLoading || disabled}
                aria-label={isListening ? 'Stop listening' : 'Start voice input'}
                aria-pressed={isListening}
                className={`h-10 w-10 sm:h-11 sm:w-11 shrink-0 rounded-lg sm:rounded-xl shadow-sm border-white/20 bg-black/30 text-white hover:bg-white/10 ${isListening ? 'animate-pulse' : ''}`}
              >
                <Mic className="h-4 w-4" />
              </Button>
            )}
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              disabled={isLoading || disabled}
              className="flex-1 min-w-0 h-10 sm:h-11 min-h-10 sm:min-h-11 rounded-lg sm:rounded-xl border border-white/10 bg-black/40 text-white placeholder:text-white/50 shadow-none focus-visible:ring-teal-500/50 text-sm sm:text-base"
              autoComplete="off"
            />
            <Button
              type="submit"
              disabled={isLoading || disabled || !input.trim()}
              className="h-10 sm:h-11 shrink-0 rounded-lg sm:rounded-xl px-3 sm:px-4 bg-gradient-to-r from-teal-400 to-indigo-600 text-white border-0 shadow-sm hover:opacity-90 disabled:opacity-50 sm:gap-2 text-sm"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
