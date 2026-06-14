import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ slug: string }>;

// GET /api/admin/brands/[slug] — full brand record for the editor.
export async function GET(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const slug = (await params).slug;
  const brand = await prisma.brand.findUnique({
    where: { slug },
    include: { _count: { select: { models: true, trims: true } } },
  });
  if (!brand) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(brand);
}

// PATCH /api/admin/brands/[slug] — name / popular / description / media / seo / brand section.
export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const slug = (await params).slug;
  const b = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (b.name != null) data.name = String(b.name);
  if ("popular" in b) data.isPopular = !!b.popular;
  if ("isPopular" in b) data.isPopular = !!b.isPopular;
  if (b.description != null) data.description = b.description === "" ? null : String(b.description);
  if (b.country != null) data.country = b.country === "" ? null : String(b.country);
  if (b.logoUrl != null) data.logoUrl = b.logoUrl === "" ? null : String(b.logoUrl);
  if (b.coverUrl != null) data.coverUrl = b.coverUrl === "" ? null : String(b.coverUrl);
  if (b.metaTitle != null) data.metaTitle = b.metaTitle === "" ? null : String(b.metaTitle);
  if (b.metaDescription != null) data.metaDescription = b.metaDescription === "" ? null : String(b.metaDescription);
  if (b.brandSection != null) data.brandSection = b.brandSection === "" ? null : String(b.brandSection);
  try {
    await prisma.brand.update({ where: { slug }, data });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "update failed" }, { status: 400 });
  }
}

// DELETE /api/admin/brands/[slug] — removes the brand + its models + trims.
export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const slug = (await params).slug;
  try {
    await prisma.brand.delete({ where: { slug } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "delete failed" }, { status: 400 });
  }
}
