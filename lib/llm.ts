export type ChatMessage = { role: "user" | "assistant" | "system"; content: string };
export type Provider = "groq" | "gemini" | "mock";

export type ChatArgs = {
  provider: Provider;
  model: string;
  messages: ChatMessage[];
  apiKey?: string;
  temperature?: number;
};

export async function chatCompletion(args: ChatArgs): Promise<string> {
  const { provider, model, messages, apiKey, temperature = 0.2 } = args;

  if (provider === "mock") {
    return (
      "[MOCK] This is a simulated response.\n\n" +
      "You asked me to: " + messages.map(m => m.content).join(" \n ") +
      "\n\nResult: Here's a concise plan and sample code block.\n\n```js\nconsole.log('hello from mock');\n```"
    );
  }

  if (provider === "groq") {
    const key = apiKey || process.env.GROQ_API_KEY;
    if (!key) throw new Error("Missing Groq API key");
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Groq error: ${res.status} ${t}`);
    }
    const data = await res.json();
    const text: string = data.choices?.[0]?.message?.content ?? "";
    return text;
  }

  if (provider === "gemini") {
    const key = apiKey || process.env.GEMINI_API_KEY;
    if (!key) throw new Error("Missing Gemini API key");

    // Convert OpenAI-style messages to Gemini contents
    const contents = messages.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    }));

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(key)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents, generationConfig: { temperature } }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Gemini error: ${res.status} ${t}`);
    }
    const data = await res.json();
    const text: string = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join("\n") ?? "";
    return text;
  }

  throw new Error(`Unsupported provider: ${provider}`);
}
