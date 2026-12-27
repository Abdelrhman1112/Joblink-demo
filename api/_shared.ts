import { GoogleGenAI } from '@google/genai';

export const MODEL_NAME = 'gemini-helium';

export interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

export interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (body: unknown) => void;
}

export function sanitizePromptData(value: unknown, maxLength: number): string {
  return String(value ?? '')
    .slice(0, maxLength)
    .replace(/</g, '‹')
    .replace(/>/g, '›');
}

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export function parseJsonSafe<T>(rawText: string | undefined): T | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const fenced = trimmed.match(/```json\s*([\s\S]*?)\s*```/);
    const candidate = fenced ? fenced[1] : trimmed.match(/\{[\s\S]*\}/)?.[0];
    if (!candidate) return null;
    try {
      return JSON.parse(candidate) as T;
    } catch {
      return null;
    }
  }
}

export function formatGeminiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; code?: number; message?: string } | undefined;
  const statusCode = Number(errObj?.status || errObj?.code || 500);
  const rawMessage = String(errObj?.message || '');

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 403,
      message: 'تعذّر الاتصال بخدمة التحليل بسبب صلاحية مفتاح API. يُرجى التحقق من المفتاح في إعدادات البيئة.',
    };
  }
  if (statusCode === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات المؤقت لخدمة التحليل. يُرجى الانتظار قليلاً والمحاولة مرة أخرى.',
    };
  }
  if (statusCode === 400) {
    return {
      status: 400,
      message: 'تعذّر معالجة المحتوى المُرسل. تأكد أن ملف PDF واضح وغير تالف ثم أعد المحاولة.',
    };
  }
  return {
    status: 502,
    message: 'حدث خطأ مؤقت أثناء التواصل مع خدمة التحليل. يُرجى المحاولة مرة أخرى بعد لحظات.',
  };
}

export function clampScore(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}
