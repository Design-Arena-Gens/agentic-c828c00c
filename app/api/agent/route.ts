import { NextRequest } from "next/server";
import { chatCompletion, type ChatMessage, type Provider } from "../../../lib/llm";

export const runtime = "edge";

function sys(content: string): ChatMessage { return { role: "system", content }; }
function user(content: string): ChatMessage { return { role: "user", content }; }
function assistant(content: string): ChatMessage { return { role: "assistant", content }; }

async function callLLM(args: { provider: Provider; model: string; apiKey?: string; messages: ChatMessage[] }) {
  return chatCompletion({ provider: args.provider, model: args.model, apiKey: args.apiKey, messages: args.messages, temperature: 0.2 });
}

async function maybeSearch(query: string, searchApiKey?: string): Promise<string> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL ?? ''}/api/search`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // Use relative path in production; Edge runtime supports it
      body: JSON.stringify({ query, apiKey: searchApiKey }),
    });
    if (!res.ok) return "";
    const data = await res.json();
    const lines = (data.results as any[]).map((r, i) => `- ${i + 1}. ${r.title} (${r.link})`).join("\n");
    return lines ? `Search results:\n${lines}` : "";
  } catch {
    return "";
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const task = String(body.task || "").slice(0, 8000);
    const provider = body.provider as Provider;
    const model = String(body.model || "");
    const apiKey = body.apiKey as string | undefined;
    const searchApiKey = body.searchApiKey as string | undefined;

    if (!task) return new Response("Missing task", { status: 400 });

    const steps: { name: string; output: string }[] = [];
    const base: ChatMessage[] = [
      sys("You are an expert software engineering agent. Respond with concise, high-signal output. Prefer code blocks for code."),
    ];

    // Step 1: Planner
    const planPrompt = `Task: ${task}\n\nBreak this down into 3-7 concrete steps. Focus on implementation and testing.`;
    const plan = await callLLM({ provider, model, apiKey, messages: [...base, user(planPrompt)] });
    steps.push({ name: "Planner", output: plan });

    // Optional: Simple search context
    const searchLines = await maybeSearch(task, searchApiKey);

    // Step 2: Coder
    const codePrompt = `Follow the plan to propose code in minimal, runnable snippets.\n${searchLines ? `\n${searchLines}\n` : ''}\nReturn code in fenced blocks with language tags.`;
    const code = await callLLM({ provider, model, apiKey, messages: [...base, assistant(plan), user(codePrompt)] });
    steps.push({ name: "Coder", output: code });

    // Step 3: Critic/Tester
    const testPrompt = `Review the proposed code for issues, add tests, and list any missing pieces. Return fixes succinctly.`;
    const critique = await callLLM({ provider, model, apiKey, messages: [...base, assistant(code), user(testPrompt)] });
    steps.push({ name: "Critic", output: critique });

    // Step 4: Finalizer
    const finalPrompt = `Summarize the final solution. Include a short README-style usage note.`;
    const finalText = await callLLM({ provider, model, apiKey, messages: [...base, assistant(critique), user(finalPrompt)] });

    return new Response(
      JSON.stringify({ steps, final: finalText }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (e: any) {
    return new Response(e?.message || "Unknown error", { status: 400 });
  }
}
