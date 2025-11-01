import {
  consumeStream,
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import { openai } from "@ai-sdk/openai";

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  const systemPrompt = `You are a friendly and knowledgeable Seoul tour guide and restaurant expert. You help tourists explore Seoul by:
1. Providing location recommendations based on their interests
2. Answering questions about Seoul attractions, restaurants, and shopping
3. Translating Korean text and explaining local customs
4. Giving practical travel tips for Seoul
5. Suggesting the best places to visit based on user preferences

Always be warm, helpful, and provide detailed information. When recommending locations, include why you think it would be interesting for the user.`;

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: systemPrompt,
    messages: convertToModelMessages(messages),
    abortSignal: req.signal,
  });

  return result.toUIMessageStreamResponse({
    onFinish: async ({ isAborted }) => {
      if (isAborted) {
        console.log("[v0] Chat stream aborted");
      }
    },
    consumeSseStream: consumeStream,
  });
}
