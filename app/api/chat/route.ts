import { NextRequest, NextResponse } from 'next/server';

// Placeholder for onboarding chat API
// Will integrate with Gemini when GEMINI_API_KEY is set
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { messages, systemPrompt } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { success: false, error: 'Messages array required' },
        { status: 400 }
      );
    }

    // TODO: Integrate with Gemini API
    // const response = await gemini.chat(messages, systemPrompt);

    return NextResponse.json({
      success: true,
      data: {
        message: 'AI integration coming soon. Using local flow for now.',
        complete: false,
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
