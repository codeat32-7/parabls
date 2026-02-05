import { NextRequest, NextResponse } from 'next/server';
import { gemini } from '@/lib/ai/gemini';
import { ONBOARDING_SYSTEM_PROMPT } from '@/lib/ai/prompts';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { success: false, error: 'Messages array required' },
        { status: 400 }
      );
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'GEMINI_API_KEY not configured' },
        { status: 503 }
      );
    }

    const response = await gemini.chat(messages, ONBOARDING_SYSTEM_PROMPT);

    // Never send raw JSON to the client — show only the conversational message
    let message = response.message ?? '';
    if (typeof message === 'string' && message.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(message);
        message = parsed.message ?? message;
      } catch {
        // keep message as-is if parse fails
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        message,
        extracted: response.extracted || {},
        readyForAccount: response.complete ?? response.readyForAccount ?? false,
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal server error' },
      { status: 500 }
    );
  }
}
