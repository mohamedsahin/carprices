import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET() {
  const guard = await requirePermission("seo");
  if (guard instanceof NextResponse) return guard;
  return NextResponse.json(await prisma.seoPage.findMany({ orderBy: { createdAt: "desc" } }));
}

export async function POST(req: NextRequest) {
  const guard = await requirePermission("seo");
  if (guard instanceof NextResponse) return guard;
  const b = await req.json().catch(() => ({}));
  if (!b.keyword || !b.title) return NextResponse.json({ error: "keyword and title required" }, { status: 400 });
  const p = await prisma.seoPage.create({
    data: {
      keyword: String(b.keyword), title: String(b.title), url: String(b.url || "#"),
      metaDescription: b.metaDescription ? String(b.metaDescription) : null,
      clicks: Number(b.clicks) || 0, position: Number(b.position) || 0, indexed: b.indexed !== false,
    },
  });
  return NextResponse.json({ ok: true, id: p.id });
}
