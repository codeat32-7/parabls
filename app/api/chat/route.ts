import { NextRequest, NextResponse } from 'next/server';
import { gemini, ALLOWED_CHAT_MODELS } from '@/lib/ai/gemini';
import { ONBOARDING_SYSTEM_PROMPT } from '@/lib/ai/prompts';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, model: modelOverride } = body;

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

    const model =
      modelOverride && ALLOWED_CHAT_MODELS.some((m) => m.id === modelOverride)
        ? modelOverride
        : undefined;
    const response = await gemini.chat(messages, ONBOARDING_SYSTEM_PROMPT, model);

    // Never send raw JSON or markdown code blocks to the client
    let message = response.message ?? '';
    if (typeof message !== 'string') message = String(message);

    const trim = message.trim();
    if (trim.includes('```') || trim.startsWith('{')) {
      let jsonStr = trim;
      const codeBlock = trim.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (codeBlock?.[1]) jsonStr = codeBlock[1].trim();
      else if (trim.startsWith('{')) jsonStr = trim;
      try {
        const parsed = JSON.parse(jsonStr);
        if (parsed && typeof parsed.message === 'string') message = parsed.message;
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
        suggestions: response.suggestions || null,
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
