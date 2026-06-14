import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/** Captures a lead/enquiry from any funnel (lead modal, chatbot, AI Finder,
 *  concierge, calculator) into the Lead table. */
export async function POST(req: NextRequest) {
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const str = (v: unknown, n: number) => (v == null ? null : String(v).slice(0, n));
  try {
    await prisma.lead.create({
      data: {
        type: str(b.type, 40) || "best-price",
        name: str(b.name, 120),
        phone: str(b.phone, 40),
        email: str(b.email, 160),
        carRef: str(b.carRef, 200),
        message: str(b.message, 2000),
        source: str(b.source, 40),
        payload: (b.payload ?? undefined) as never,
      },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "save failed" }, { status: 500 });
  }
}
