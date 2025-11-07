import { NextRequest } from "next/server";

export const runtime = "edge";

type SearchResult = { title: string; link: string; snippet?: string };

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const query = String(body.query || "").slice(0, 500);
    const apiKey = (body.apiKey as string | undefined) || process.env.SERPER_API_KEY;

    if (!query) return new Response(JSON.stringify({ results: [] }), { status: 200 });

    if (!apiKey) {
      // Mocked results when no key
      const mock: SearchResult[] = [
        { title: "Mock Result 1", link: "https://example.com/1", snippet: "This is a mock search result" },
        { title: "Mock Result 2", link: "https://example.com/2", snippet: "Another mock item" },
      ];
      return new Response(JSON.stringify({ results: mock, provider: "mock" }), { status: 200 });
    }

    const res = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, num: 5 }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Serper error: ${res.status} ${t}`);
    }
    const data = await res.json();
    const organic = (data.organic ?? []) as any[];
    const results: SearchResult[] = organic.slice(0, 5).map((o) => ({ title: o.title, link: o.link, snippet: o.snippet }));

    return new Response(JSON.stringify({ results, provider: "serper" }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(e?.message || "Unknown error", { status: 400 });
  }
}
