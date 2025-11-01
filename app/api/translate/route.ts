import { generateText } from "ai";
import { openai } from "@ai-sdk/openai";

export async function POST(req: Request) {
  const { text, targetLanguage = "English" } = await req.json();

  if (!text) {
    return Response.json({ error: "Text is required" }, { status: 400 });
  }

  const { text: translatedText } = await generateText({
    model: openai("gpt-4o-mini"),
    prompt: `Translate the following text to ${targetLanguage}. Also provide a brief cultural context or explanation if relevant.

Text to translate: "${text}"

Format your response as:
Translation: [translated text]
Context: [brief explanation]`,
    maxOutputTokens: 500,
  });

  return Response.json({ translation: translatedText });
}
