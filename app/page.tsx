import { db, type Summary } from "@/lib/supabase";
import { SubmitButton } from "./submit-button";

// Always read fresh from Supabase, never from a build-time cache.
export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const { data, error: readError } = await db()
    .from("summaries")
    .select("id, url, title, summary, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  const summaries = (data ?? []) as Summary[];

  return (
    <main>
      <h1>Article summarizer</h1>

      <form action="/api/summarize" method="post">
        <input name="url" type="url" required placeholder="https://..." style={{ width: "70%" }} />{" "}
        <SubmitButton />
      </form>
      {error && <p style={{ color: "crimson" }}>{error}</p>}
      {readError && <p style={{ color: "crimson" }}>Couldn't load summaries: {readError.message}</p>}

      <h2>Saved summaries ({summaries.length})</h2>
      {summaries.map((s) => (
        <article key={s.id} style={{ marginBottom: "1.5rem" }}>
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.title || s.url}
          </a>
          <div style={{ fontSize: 12, color: "#666" }}>{new Date(s.created_at).toLocaleString("en-GB")}</div>
          <p style={{ whiteSpace: "pre-wrap" }}>{s.summary}</p>
        </article>
      ))}
    </main>
  );
}
