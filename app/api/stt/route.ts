import { NextRequest, NextResponse } from "next/server";

/**
 * Speech-to-text proxy (Deepgram). The browser posts raw recorded audio bytes
 * (e.g. audio/webm from MediaRecorder) as the request body; we forward them to
 * Deepgram and return { transcript }.
 *
 * No DEEPGRAM_API_KEY → 501, and the client simply hides the mic button.
 */
export async function POST(req: NextRequest) {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "STT disabled — set DEEPGRAM_API_KEY" }, { status: 501 });
  }

  const contentType = req.headers.get("content-type") || "audio/webm";
  const audio = await req.arrayBuffer();
  if (!audio || audio.byteLength < 200) {
    return NextResponse.json({ error: "no audio" }, { status: 400 });
  }

  try {
    const res = await fetch(
      "https://api.deepgram.com/v1/listen?model=nova-2&smart_format=true&punctuate=true",
      {
        method: "POST",
        headers: { authorization: `Token ${key}`, "content-type": contentType },
        body: Buffer.from(audio),
      },
    );
    if (!res.ok) {
      const detail = await res.text();
      return NextResponse.json({ error: "stt upstream", detail: detail.slice(0, 300) }, { status: 502 });
    }
    const data = await res.json();
    const transcript = data?.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "";
    return NextResponse.json({ transcript });
  } catch {
    return NextResponse.json({ error: "stt upstream" }, { status: 502 });
  }
}
