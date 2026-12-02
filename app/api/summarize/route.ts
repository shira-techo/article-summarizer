import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { fetchArticle, parseUrl } from "@/lib/fetch-article";
import { summarize } from "@/lib/summarize";

export const maxDuration = 60;

// The form on the home page posts here. Everything runs on the server:
// fetch the page -> ask the LLM -> save to Supabase -> send the browser back home.
export async function POST(req: Request) {
  const form = await req.formData();
  const home = new URL("/", req.url);

  try {
    const url = parseUrl(String(form.get("url") ?? ""));
    const { title, text } = await fetchArticle(url);
    const summary = await summarize(title, text);

    const { error } = await db().from("summaries").insert({ url: url.href, title, summary });
    if (error) throw new Error(`Saving failed: ${error.message}`);
  } catch (e) {
    console.error("summarize failed:", e);
    home.searchParams.set("error", e instanceof Error ? e.message : "Something went wrong.");
  }

  return NextResponse.redirect(home, 303);
}
