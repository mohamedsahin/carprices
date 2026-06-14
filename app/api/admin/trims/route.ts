import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

const pt = (t: { fuelType?: string | null; isElectric?: boolean }) =>
  t.isElectric || /electric/i.test(t.fuelType || "") ? "ev" : /hybrid/i.test(t.fuelType || "") ? "hybrid" : "ice";

// GET /api/admin/trims?brand=<name> — real trims (filtered by brand).
export async function GET(req: NextRequest) {
  const guard = await requirePermission("cars");
  if (guard instanceof NextResponse) return guard;
  const brand = req.nextUrl.searchParams.get("brand");
  const where = brand && brand !== "all"
    ? { model: { brand: { name: { equals: brand, mode: "insensitive" as const } } } }
    : {};
  const trims = await prisma.trim.findMany({
    where,
    take: 1200,
    orderBy: [{ model: { brand: { name: "asc" } } }, { model: { name: "asc" } }, { highTrim: "desc" }, { price: "asc" }],
    select: {
      id: true, name: true, year: true, price: true, fuelType: true, transmission: true, isElectric: true,
      featuredImage: true, highTrim: true, modelId: true,
      model: { select: { name: true, brand: { select: { name: true } } } },
    },
  });
  const data = trims.map((t) => ({
    id: t.id, name: t.name, model: t.model.name, brand: t.model.brand.name, modelId: t.modelId,
    year: t.year || "—", price: t.price || 0, pt: pt(t), transmission: t.transmission || "",
    image: t.featuredImage || null, highTrim: t.highTrim,
  }));
  return NextResponse.json(data);
}
