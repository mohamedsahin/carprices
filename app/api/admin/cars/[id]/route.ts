import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

type P = Promise<{ id: string }>;

// GET /api/admin/cars/[id] — full model record for the editor.
export async function GET(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const model = await prisma.model.findUnique({
    where: { id },
    include: {
      brand: { select: { id: true, name: true, slug: true } },
      bodyType: { select: { id: true, name: true } },
      trims: {
        orderBy: [{ highTrim: "desc" }, { year: "desc" }, { price: "asc" }],
        select: { id: true, name: true, year: true, price: true, fuelType: true, isElectric: true, highTrim: true, featuredImage: true },
      },
    },
  });
  if (!model) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(model);
}

// PATCH /api/admin/cars/[id] — update model identity / status / copy / featured / media / body.
export async function PATCH(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  const b = await req.json().catch(() => ({}));

  const data: Record<string, unknown> = {};
  if (b.status) data.status = String(b.status).toUpperCase();
  if (b.model != null) data.name = String(b.model);
  if (b.name != null) data.name = String(b.name);
  if (b.slug != null && b.slug !== "") data.slug = String(b.slug);
  if (b.price != null) data.minPrice = Number(b.price) || null;
  if (b.maxPrice != null) data.maxPrice = Number(b.maxPrice) || null;
  if (b.desc != null) data.description = b.desc === "" ? null : String(b.desc);
  if (b.description != null) data.description = b.description === "" ? null : String(b.description);
  if (b.meta != null) data.metaTitle = b.meta === "" ? null : String(b.meta);
  if (b.metaTitle != null) data.metaTitle = b.metaTitle === "" ? null : String(b.metaTitle);
  if (b.featuredImage != null) data.featuredImage = b.featuredImage === "" ? null : String(b.featuredImage);
  if ("isFeatured" in b) data.isFeatured = b.isFeatured === true || b.isFeatured === "true";
  if ("isElectricFeatured" in b) data.isElectricFeatured = b.isElectricFeatured === true || b.isElectricFeatured === "true";
  if ("bodyTypeId" in b) data.bodyTypeId = b.bodyTypeId == null || b.bodyTypeId === "" ? null : Number(b.bodyTypeId);
  else if (b.body != null) {
    const bt = await prisma.bodyType.findFirst({ where: { name: { equals: String(b.body), mode: "insensitive" } } });
    if (bt) data.bodyTypeId = bt.id;
  }
  if (b.year != null) data.years = [Number(b.year) || 2025];

  // pick the flagship trim for this model (one high trim per model)
  const highTrimId = b.highTrimId != null && b.highTrimId !== "" ? Number(b.highTrimId) : null;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.model.update({ where: { id }, data });
      if (highTrimId) {
        await tx.trim.updateMany({ where: { modelId: id }, data: { highTrim: false } });
        await tx.trim.updateMany({ where: { id: highTrimId, modelId: id }, data: { highTrim: true } });
      }
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "update failed" }, { status: 400 });
  }
}

// DELETE /api/admin/cars/[id]
export async function DELETE(req: NextRequest, { params }: { params: P }) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const id = Number((await params).id);
  try {
    await prisma.model.delete({ where: { id } }); // cascades to trims
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "delete failed" }, { status: 400 });
  }
}
