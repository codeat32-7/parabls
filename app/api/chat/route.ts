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

    return NextResponse.json({
      success: true,
      data: {
        message: response.message,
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
