import axios from 'axios';
import { API_BASE_URL } from '../utils/apiBase';

const api = axios.create({
  baseURL: `${API_BASE_URL}/ai`,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface AiChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  image?: string;
}

export interface AiLessonContext {
  courseTitle?: string;
  phaseTitle?: string;
  moduleTitle?: string;
  contentType?: string;
  lessonDescription?: string;
  lessonContent?: string;
  studentName?: string;
}

/**
 * Standard non-streaming chat
 */
export async function chatWithAi(
  messages: AiChatMessage[],
  context?: AiLessonContext
): Promise<string> {
  const res = await api.post('/chat', { messages, context, stream: false });
  return res.data?.message || '';
}

/**
 * Realtime streaming chat with Server-Sent Events (SSE)
 */
export async function streamAiChat({
  messages,
  context,
  onChunk,
  onDone,
  onError,
  signal,
}: {
  messages: AiChatMessage[];
  context?: AiLessonContext;
  onChunk: (textChunk: string) => void;
  onDone: (fullText: string) => void;
  onError?: (err: Error) => void;
  signal?: AbortSignal;
}): Promise<void> {
  let accumulated = '';
  try {
    const res = await fetch(`${API_BASE_URL}/ai/chat?stream=true`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ messages, context, stream: true }),
      signal,
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`AI Streaming failed (${res.status}): ${errText}`);
    }

    if (!res.body) {
      throw new Error('Response body stream is not available');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith(':')) continue;

        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.replace(/^data:\s*/, '').trim();
          if (jsonStr === '[DONE]') {
            continue;
          }
          try {
            const parsed = JSON.parse(jsonStr);
            if (parsed.error) {
              const errMsg = typeof parsed.error === 'string' ? parsed.error : parsed.error.message || JSON.stringify(parsed.error);
              throw new Error(errMsg);
            }
            const content = parsed.choices?.[0]?.delta?.content || parsed.message || '';
            if (content) {
              accumulated += content;
              onChunk(content);
            }
          } catch (e: any) {
            if (jsonStr.includes('"error":') || jsonStr.includes('error')) {
              throw e;
            }
            // If raw text chunk without JSON wrapping
            accumulated += jsonStr;
            onChunk(jsonStr);
          }
        }
      }
    }

    onDone(accumulated);
  } catch (err: any) {
    if (err.name === 'AbortError') {
      onDone(accumulated);
      return;
    }
    if (onError) onError(err);
    else throw err;
  }
}

/**
 * Generate structured lesson summary
 */
export async function getAiSummary(
  content: string,
  context?: AiLessonContext
): Promise<string> {
  const res = await api.post('/summarize', { content, context });
  return res.data?.summary || '';
}

/**
 * Generate multiple-choice quiz questions
 */
export async function generateQuizFromContent(
  content: string,
  count = 5,
  context?: AiLessonContext
) {
  const res = await api.post('/generate-quiz', { content, count, context });
  return res.data?.questions || [];
}

/**
 * Explain a quiz option
 */
export async function getQuizExplanation({
  question,
  selectedOptionText,
  correctOptionText,
  isCorrect,
  context,
}: {
  question: string;
  selectedOptionText: string;
  correctOptionText: string;
  isCorrect: boolean;
  context?: AiLessonContext;
}): Promise<string> {
  const res = await api.post('/explain-quiz', {
    question,
    selectedOptionText,
    correctOptionText,
    isCorrect,
    context,
  });
  return res.data?.explanation || '';
}
