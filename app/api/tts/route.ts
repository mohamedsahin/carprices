import { NextRequest, NextResponse } from "next/server";

/**
 * Text-to-speech proxy (Cartesia). The browser posts { text }; we return the
 * spoken audio as audio/mpeg bytes for the client to play.
 *
 * No CARTESIA_API_KEY → 501. If Cartesia rejects (e.g. 402 out of credits) we
 * pass the status through so the client can stay silent without breaking chat.
 */
const DEFAULT_VOICE = "db6b0ed5-d5d3-463d-ae85-518a07d3c2b4"; // "Skylar — Friendly Guide" (en-US)

export async function POST(req: NextRequest) {
  const key = process.env.CARTESIA_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "TTS disabled — set CARTESIA_API_KEY" }, { status: 501 });
  }

  let text = "";
  try {
    text = String((await req.json()).text ?? "").trim();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  if (!text) {
    return NextResponse.json({ error: "no text" }, { status: 400 });
  }
  text = text.slice(0, 1000); // keep clips short + cheap

  try {
    const res = await fetch("https://api.cartesia.ai/tts/bytes", {
      method: "POST",
      headers: {
        "X-API-Key": key,
        "Cartesia-Version": "2024-11-13",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model_id: "sonic-2",
        transcript: text,
        voice: { mode: "id", id: process.env.CARTESIA_VOICE_ID || DEFAULT_VOICE },
        output_format: { container: "mp3", sample_rate: 44100, bit_rate: 128000 },
      }),
    });
    if (!res.ok) {
      const detail = await res.text();
      return NextResponse.json({ error: "tts upstream", detail: detail.slice(0, 300) }, { status: res.status });
    }
    const audio = await res.arrayBuffer();
    return new NextResponse(audio, {
      headers: { "content-type": "audio/mpeg", "cache-control": "no-store" },
    });
  } catch {
    return NextResponse.json({ error: "tts upstream" }, { status: 502 });
  }
}
