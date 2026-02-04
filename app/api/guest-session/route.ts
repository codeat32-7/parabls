import { NextRequest, NextResponse } from 'next/server';
import { saveGuestSession, getGuestSession, deleteGuestSession } from '@/lib/db/supabase';
import { ChatMessage } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const { sessionId, conversation, extractedData } = await request.json();

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID required' },
        { status: 400 }
      );
    }

    await saveGuestSession(sessionId, conversation as ChatMessage[], extractedData);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Guest session error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID required' },
        { status: 400 }
      );
    }

    const session = await getGuestSession(sessionId);

    if (!session) {
      return NextResponse.json({ success: true, data: null });
    }

    return NextResponse.json({
      success: true,
      data: {
        conversation: session.conversation,
        extractedData: session.extracted_data,
      },
    });
  } catch (error) {
    console.error('Get guest session error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get('sessionId');

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: 'Session ID required' },
        { status: 400 }
      );
    }

    await deleteGuestSession(sessionId);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete guest session error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
