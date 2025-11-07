import { NextRequest } from "next/server";
import { chatCompletion, type Provider, type ChatMessage } from "../../../lib/llm";

export const runtime = "edge";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const provider = body.provider as Provider;
    const model = String(body.model);
    const apiKey = body.apiKey as string | undefined;
    const messages = (body.messages as ChatMessage[]) ?? [];
    const temperature = typeof body.temperature === 'number' ? body.temperature : 0.2;

    const text = await chatCompletion({ provider, model, apiKey, messages, temperature });
    return new Response(JSON.stringify({ text }), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (e: any) {
    return new Response(e?.message || "Unknown error", { status: 400 });
  }
}
