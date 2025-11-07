"use client";

import { useEffect, useMemo, useState } from "react";

type Provider = "groq" | "gemini" | "mock";

type AgentResponse = {
  steps: { name: string; output: string }[];
  final: string;
};

const PROVIDER_MODELS: Record<Provider, string[]> = {
  groq: ["llama-3.1-8b-instant", "llama-3.1-70b-versatile"],
  gemini: ["gemini-1.5-flash", "gemini-1.5-pro"],
  mock: ["mock-small"],
};

export default function Page() {
  const [task, setTask] = useState<string>(
    "Build a simple todo app in React with localStorage persistence and unit tests"
  );
  const [provider, setProvider] = useState<Provider>("mock");
  const [model, setModel] = useState<string>(PROVIDER_MODELS["mock"][0]);
  const [groqKey, setGroqKey] = useState<string>("");
  const [geminiKey, setGeminiKey] = useState<string>("");
  const [serperKey, setSerperKey] = useState<string>("");
  const [running, setRunning] = useState<boolean>(false);
  const [result, setResult] = useState<AgentResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("agentic-keys");
    if (stored) {
      try {
        const v = JSON.parse(stored);
        setGroqKey(v.groqKey ?? "");
        setGeminiKey(v.geminiKey ?? "");
        setSerperKey(v.serperKey ?? "");
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "agentic-keys",
      JSON.stringify({ groqKey, geminiKey, serperKey })
    );
  }, [groqKey, geminiKey, serperKey]);

  useEffect(() => {
    const models = PROVIDER_MODELS[provider];
    if (!models.includes(model)) setModel(models[0]);
  }, [provider]);

  const canRun = useMemo(() => !!task && !!provider && !!model, [task, provider, model]);

  async function runAgent() {
    setRunning(true);
    setResult(null);
    setError(null);
    try {
      const apiKey = provider === "groq" ? groqKey : provider === "gemini" ? geminiKey : "";
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, provider, model, apiKey, searchApiKey: serperKey }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Request failed: ${res.status}`);
      }
      const data = (await res.json()) as AgentResponse;
      setResult(data);
    } catch (e: any) {
      setError(e?.message || "Unknown error");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="stack">
      <div className="card">
        <div className="row">
          <div className="col">
            <label>Task</label>
            <textarea value={task} onChange={(e) => setTask(e.target.value)} placeholder="Describe your coding task..." />
          </div>
        </div>
        <div className="row">
          <div className="col">
            <label>Provider</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value as Provider)}>
              <option value="mock">Mock (no key)</option>
              <option value="groq">Groq</option>
              <option value="gemini">Gemini</option>
            </select>
          </div>
          <div className="col">
            <label>Model</label>
            <select value={model} onChange={(e) => setModel(e.target.value)}>
              {PROVIDER_MODELS[provider].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="col" style={{ minWidth: 320 }}>
            <label>Keys</label>
            <div className="row">
              <input
                placeholder="Groq API Key"
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
              />
              <input
                placeholder="Gemini API Key"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
            </div>
            <div className="row" style={{ marginTop: 8 }}>
              <input
                placeholder="Serper API Key (optional search)"
                value={serperKey}
                onChange={(e) => setSerperKey(e.target.value)}
              />
            </div>
            <div className="small">Keys are stored locally in your browser only.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 12 }}>
          <button disabled={!canRun || running} onClick={runAgent}>{running ? 'Running?' : 'Run Agent'}</button>
          <span className="badge">{provider.toUpperCase()}</span>
        </div>
      </div>

      {error && (
        <div className="card">
          <div className="error">{error}</div>
        </div>
      )}

      {result && (
        <div className="card">
          <h3>Agent Run</h3>
          {result.steps.map((s, idx) => (
            <div key={idx} className="step">
              <div className="small">Step {idx + 1}: {s.name}</div>
              <pre className="code">{s.output}</pre>
            </div>
          ))}
          <h4>Final Answer</h4>
          <pre className="code">{result.final}</pre>
        </div>
      )}

      <div className="card">
        <div className="small">Tips: Use Mock to try without keys. For real results, add Groq or Gemini keys. Optional: Serper key to enable simple web search.</div>
      </div>
    </div>
  );
}
