import "server-only";
import { GoogleGenAI } from "@google/genai";

export async function summarize(title: string | null, text: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY must be set");
  const ai = new GoogleGenAI({ apiKey });

  const res = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    contents:
      "Summarize this article in 3 to 5 short sentences, in the article's own language. " +
      "Plain text, no headings or bullet points. Ignore leftover menu or cookie text.\n\n" +
      (title ? `Title: ${title}\n\n` : "") +
      text,
  });

  const summary = res.text?.trim();
  if (!summary) throw new Error("The model returned an empty summary.");
  return summary;
}
