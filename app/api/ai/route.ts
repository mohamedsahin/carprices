import { NextRequest, NextResponse } from "next/server";

/**
 * LLM proxy for the site's client AI features (chatbot, AI Finder, price
 * verdict, FAQ, listing copy). The browser bridge (/js/ai-bridge.js) posts
 * { messages } here. Powered by Groq (open-source Llama, OpenAI-compatible).
 *
 * With no GROQ_API_KEY set this returns 501 and every feature falls back to
 * its built-in local logic — so the app still works out of the box.
 *
 * To enable real AI: set GROQ_API_KEY in .env.local and restart.
 */
export async function POST(req: NextRequest) {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "AI disabled — set GROQ_API_KEY" }, { status: 501 });
  }

  let messages: { role: string; content: string }[] = [];
  try {
    const body = await req.json();
    messages = body.messages || [];
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (!messages.length) {
    return NextResponse.json({ error: "no messages" }, { status: 400 });
  }

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
        messages: messages.map((m) => ({
          role: m.role === "assistant" ? "assistant" : m.role === "system" ? "system" : "user",
          content: String(m.content ?? ""),
        })),
        max_tokens: 1024,
        temperature: 0.6,
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      return NextResponse.json({ error: "upstream error", detail: detail.slice(0, 300) }, { status: 502 });
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? "";
    return NextResponse.json({ text });
  } catch {
    return NextResponse.json({ error: "upstream error" }, { status: 502 });
  }
}
