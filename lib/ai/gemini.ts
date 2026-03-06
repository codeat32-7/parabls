// ============================================
// parablr - Gemini AI Client
// ============================================

import { 
  ChatCompletionResponse, 
  FitAnalysisResponse, 
  EmailDraftResponse,
  UserProfile,
  Job,
  Company 
} from '@/types';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash-lite';

/** Allowed model IDs for chat (user-selectable). */
export const ALLOWED_CHAT_MODELS = [
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
  { id: 'gemini-3-pro-preview', label: 'Gemini 3 Pro' },
] as const;
export type AllowedChatModelId = (typeof ALLOWED_CHAT_MODELS)[number]['id'];

function resolveModel(override?: string | null): string {
  if (override && ALLOWED_CHAT_MODELS.some((m) => m.id === override)) return override;
  return DEFAULT_MODEL;
}

interface GeminiMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

interface GeminiRequest {
  contents: GeminiMessage[];
  generationConfig?: {
    temperature?: number;
    topK?: number;
    topP?: number;
    maxOutputTokens?: number;
  };
  systemInstruction?: {
    parts: { text: string }[];
  };
}

interface GeminiResponse {
  candidates: {
    content: {
      parts: { text: string }[];
    };
  }[];
}

class GeminiClient {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY || '';
    if (!this.apiKey) {
      console.warn('GEMINI_API_KEY not set. AI features will not work.');
    }
  }

  private async makeRequest(request: GeminiRequest, modelOverride?: string | null): Promise<string> {
    const model = resolveModel(modelOverride);
    const response = await fetch(
      `${GEMINI_API_URL}/${model}:generateContent?key=${this.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      try {
        const err = JSON.parse(errorText);
        const code = err?.error?.code ?? err?.error?.status;
        const msg = err?.error?.message ?? '';
        if (code === 429 || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('quota')) {
          console.error('Gemini rate limit:', errorText);
          throw new Error('Rate limit reached. Please try again in a minute.');
        }
      } catch (e) {
        if (e instanceof Error && e.message === 'Rate limit reached. Please try again in a minute.')
          throw e;
      }
      console.error('Gemini API error:', errorText);
      throw new Error('AI is temporarily unavailable. Please try again.');
    }

    const data: GeminiResponse = await response.json();
    return data.candidates[0]?.content?.parts[0]?.text || '';
  }

  /**
   * Single-turn text generation with system instruction (e.g. for criteria summaries).
   * Returns raw response text; caller parses as needed.
   */
  async generateText(
    systemInstruction: string,
    userContent: string,
    maxTokens = 1024
  ): Promise<string> {
    const request: GeminiRequest = {
      contents: [{ role: 'user', parts: [{ text: userContent }] }],
      systemInstruction: { parts: [{ text: systemInstruction }] },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: maxTokens,
      },
    };
    return this.makeRequest(request);
  }

  // ============================================
  // Onboarding Conversation
  // ============================================

  async chat(
    messages: { role: 'user' | 'assistant'; content: string }[],
    systemPrompt: string,
    modelOverride?: string | null
  ): Promise<ChatCompletionResponse> {
    const geminiMessages: GeminiMessage[] = messages.map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    const request: GeminiRequest = {
      contents: geminiMessages,
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 768, // Keep responses concise for lower latency; increase if replies get cut off
      },
    };

    const responseText = await this.makeRequest(request, modelOverride);
    return this.parseChatResponse(responseText);
  }

  /**
   * Parse Gemini's reply into { message, extracted, readyForAccount }.
   * We ask for JSON in the prompt, but the model may return:
   * - raw JSON: { "message": "...", ... }
   * - markdown-wrapped: ```json\n{ ... }\n```
   * - intro + code block: "Here you go:\n\n```json\n{ ... }\n```"
   * So we always look for JSON (inside a code block or the whole string) and parse once.
   */
  private parseChatResponse(responseText: string): ChatCompletionResponse {
    const trimmed = responseText.trim();

    // 1) If there's a markdown code block, parse the content inside it (handles any position)
    const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonCandidate = codeBlockMatch ? codeBlockMatch[1].trim() : trimmed;

    try {
      const parsed = JSON.parse(jsonCandidate);
      if (parsed && typeof parsed.message === 'string') {
        return {
          message: parsed.message,
          extracted: parsed.extracted ?? {},
          readyForAccount: parsed.readyForAccount ?? false,
          suggestions: parsed.suggestions ?? null,
        };
      }
    } catch {
      // 2) Not valid JSON — try to pull out a {...} object (e.g. trailing text after JSON)
      const brace = jsonCandidate.indexOf('{');
      if (brace !== -1) {
        try {
          const parsed = JSON.parse(jsonCandidate.slice(brace));
          if (parsed && typeof parsed.message === 'string') {
            return {
              message: parsed.message,
              extracted: parsed.extracted ?? {},
              readyForAccount: parsed.readyForAccount ?? false,
              suggestions: parsed.suggestions ?? null,
            };
          }
        } catch {
          // fall through to message extraction
        }
      }

      // 3) Last resort: extract "message" value from the raw string so we never show JSON
      const start = responseText.indexOf('"message"');
      if (start !== -1) {
        const valueStart = responseText.indexOf('"', start + 10) + 1;
        if (valueStart > 0) {
          let end = valueStart;
          while (end < responseText.length) {
            const c = responseText[end];
            if (c === '\\') {
              end += 2;
              continue;
            }
            if (c === '"') break;
            end++;
          }
          const raw = responseText.slice(valueStart, end);
          if (raw.length > 0) {
            const unescaped = raw.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\\\/g, '\\');
            return { message: unescaped, extracted: {}, readyForAccount: false, suggestions: null };
          }
        }
      }
    }

    return { message: responseText, extracted: {}, readyForAccount: false, suggestions: null };
  }

  // ============================================
  // Fit Analysis
  // ============================================

  async analyzeFit(
    profile: UserProfile,
    job: Job,
    company: Company
  ): Promise<FitAnalysisResponse> {
    const systemPrompt = `You are a career advisor analyzing job fit. 
    Respond ONLY with valid JSON in this exact format:
    {
      "fitScore": "strong_fit" | "good_fit" | "stretch" | "poor_fit",
      "reasoning": "2-3 sentence explanation",
      "skillMatch": {
        "matched": ["skill1", "skill2"],
        "missing": ["skill3"],
        "transferable": [{"from": "skill4", "to": "skill5"}]
      },
      "concerns": ["any red flags"],
      "highlights": ["why this could be great"]
    }`;

    const userPrompt = `Analyze this job against the candidate's profile.

CANDIDATE PROFILE:
- Current Role: ${profile.currentRole} at ${profile.currentCompany}
- Years Experience: ${profile.yearsExperience}
- Daily Work (what they actually do): ${profile.dailyWork || 'Not specified'}
- Skills: ${profile.skills.join(', ')}
- Target Roles: ${profile.targetRoles.join(', ')}
- Location Preferences: ${profile.locationPrefs?.locations?.join(', ') || 'Flexible'}
- Work Mode: ${profile.workModePrefs?.join(', ') || 'Flexible'}
- Industries: ${profile.industryPrefs?.join(', ') || 'Open'}

JOB:
- Title: ${job.title}
- Company: ${company.name}
- Location: ${job.location || 'Not specified'}
- Work Mode: ${job.workMode || 'Not specified'}
- Required Skills: ${job.requiredSkills?.join(', ') || 'Not specified'}
- Description: ${job.description?.slice(0, 1000) || 'Not available'}`;

    const request: GeminiRequest = {
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1024,
      },
    };

    const responseText = await this.makeRequest(request);
    const trimmed = responseText.trim();
    const codeBlockMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
    const jsonStr = codeBlockMatch ? codeBlockMatch[1].trim() : trimmed;
    try {
      return JSON.parse(jsonStr) as FitAnalysisResponse;
    } catch {
      const brace = jsonStr.indexOf('{');
      if (brace !== -1) {
        const parsed = JSON.parse(jsonStr.slice(brace)) as FitAnalysisResponse;
        if (parsed?.fitScore && parsed?.reasoning) return parsed;
      }
      throw new Error('Invalid fit analysis response');
    }
  }

  // ============================================
  // Resume Generation
  // ============================================

  async generateResumeSummary(profile: UserProfile): Promise<string> {
    const systemPrompt = `You are a professional resume writer. 
    Write a concise, impactful professional summary (2-3 sentences).
    Focus on achievements and value proposition.
    Do not use generic phrases like "results-driven" or "team player".
    Be specific to the person's actual experience.`;

    const userPrompt = `Write a professional summary for:
- Current: ${profile.currentRole} at ${profile.currentCompany}
- Experience: ${profile.yearsExperience} years
- Skills: ${profile.skills.join(', ')}
- Daily work: ${profile.dailyWork}
- Looking for: ${profile.targetRoles.join(', ')}`;

    const request: GeminiRequest = {
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 256,
      },
    };

    return await this.makeRequest(request);
  }

  // ============================================
  // Email Drafting
  // ============================================

  async draftEmail(
    profile: UserProfile,
    job: Job,
    company: Company,
    contact: { name: string; title: string | null },
    resumeLink: string
  ): Promise<EmailDraftResponse> {
    const systemPrompt = `You are helping someone write a cold outreach email for a job.
    The email should:
    - Be under 150 words
    - Sound human, not templated
    - Reference specific connection between their background and the role
    - Include the resume link naturally
    - End with a soft ask, not desperate
    
    Respond ONLY with valid JSON:
    {
      "subject": "email subject line",
      "body": "email body"
    }`;

    const userPrompt = `Write an outreach email:

FROM: ${profile.fullName}
BACKGROUND: ${profile.currentRole} at ${profile.currentCompany}, ${profile.yearsExperience} years experience
SKILLS: ${profile.skills.join(', ')}

TO: ${contact.name}${contact.title ? ` (${contact.title})` : ''}
COMPANY: ${company.name}
ROLE: ${job.title}
JOB DETAILS: ${job.description?.slice(0, 500)}

RESUME LINK: ${resumeLink}`;

    const request: GeminiRequest = {
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 512,
      },
    };

    const responseText = await this.makeRequest(request);
    return JSON.parse(responseText);
  }

  // ============================================
  // Job Description Parsing
  // ============================================

  async parseJobDescription(rawDescription: string): Promise<{
    responsibilities: string[];
    requiredSkills: string[];
    niceToHaveSkills: string[];
    seniorityLevel: string;
    workMode: string | null;
  }> {
    const systemPrompt = `Parse this job description and extract key information.
    Respond ONLY with valid JSON:
    {
      "responsibilities": ["key responsibility 1", "key responsibility 2"],
      "requiredSkills": ["required skill 1", "required skill 2"],
      "niceToHaveSkills": ["nice to have 1"],
      "seniorityLevel": "junior" | "mid" | "senior" | "lead" | "manager" | "director",
      "workMode": "remote" | "hybrid" | "office" | null
    }`;

    const request: GeminiRequest = {
      contents: [{ role: 'user', parts: [{ text: rawDescription }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 1024,
      },
    };

    const responseText = await this.makeRequest(request);
    return JSON.parse(responseText);
  }
}

// Export singleton instance
export const gemini = new GeminiClient();
